from datetime import datetime, timezone
from fastapi import FastAPI, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import chromadb
import hashlib
import sqlite3
import secrets
from pathlib import Path
from uuid import uuid4
import requests

app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "app.db"

# Connect to the database we just built
client = chromadb.PersistentClient(path="./project_database")
collection = client.get_collection(name="my_codebase")

OLLAMA_GENERATE_URL = "http://localhost:11434/api/generate"
OLLAMA_EMBED_URL = "http://localhost:11434/api/embeddings"
GUEST_MESSAGE_LIMIT = 15


class AuthPayload(BaseModel):
    name: str | None = None
    email: str
    password: str


class ChatPayload(BaseModel):
    prompt: str


class GuestSessionPayload(BaseModel):
    token: str


def get_db_connection():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def initialize_database():
    with get_db_connection() as connection:
        connection.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_salt TEXT NOT NULL,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS sessions (
                token TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY(user_id) REFERENCES users(id)
            );

            CREATE TABLE IF NOT EXISTS chat_messages (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                role TEXT NOT NULL,
                text TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY(user_id) REFERENCES users(id)
            );

            CREATE TABLE IF NOT EXISTS guest_sessions (
                token TEXT PRIMARY KEY,
                used_messages INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            );
            """
        )


initialize_database()


def hash_password(password: str, salt: str) -> str:
    return hashlib.sha256(f"{salt}:{password}".encode("utf-8")).hexdigest()


def normalize_email(email: str) -> str:
    normalized = email.strip().lower()
    if "@" not in normalized or normalized.startswith("@") or normalized.endswith("@"): 
        raise HTTPException(status_code=422, detail="Enter a valid email address.")
    return normalized


def serialize_user(user):
    return {
        "id": user["id"],
        "name": user["name"],
        "email": user["email"],
        "createdAt": user["created_at"],
    }


def create_session(user_id: str) -> str:
    token = secrets.token_urlsafe(32)
    created_at = datetime.now(timezone.utc).isoformat()
    with get_db_connection() as connection:
        connection.execute(
            "INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)",
            (token, user_id, created_at),
        )
    return token


def get_user_by_session(token: str):
    with get_db_connection() as connection:
        return connection.execute(
            """
            SELECT users.*
            FROM sessions
            JOIN users ON users.id = sessions.user_id
            WHERE sessions.token = ?
            """,
            (token,),
        ).fetchone()


def create_guest_session() -> dict:
    token = secrets.token_urlsafe(32)
    created_at = datetime.now(timezone.utc).isoformat()
    with get_db_connection() as connection:
        connection.execute(
            "INSERT INTO guest_sessions (token, used_messages, created_at) VALUES (?, ?, ?)",
            (token, 0, created_at),
        )

    return {
        "token": token,
        "usedMessages": 0,
        "remainingMessages": GUEST_MESSAGE_LIMIT,
    }


def get_guest_session(token: str):
    with get_db_connection() as connection:
        return connection.execute(
            "SELECT token, used_messages, created_at FROM guest_sessions WHERE token = ?",
            (token,),
        ).fetchone()


def consume_guest_message(token: str):
    with get_db_connection() as connection:
        session = connection.execute(
            "SELECT used_messages FROM guest_sessions WHERE token = ?",
            (token,),
        ).fetchone()

        if not session:
            return None

        used_messages = session["used_messages"]
        if used_messages >= GUEST_MESSAGE_LIMIT:
            return {
                "usedMessages": used_messages,
                "remainingMessages": 0,
                "limitReached": True,
            }

        next_used = used_messages + 1
        connection.execute(
            "UPDATE guest_sessions SET used_messages = ? WHERE token = ?",
            (next_used, token),
        )

    return {
        "usedMessages": next_used,
        "remainingMessages": max(GUEST_MESSAGE_LIMIT - next_used, 0),
        "limitReached": next_used >= GUEST_MESSAGE_LIMIT,
    }


def extract_bearer_token(authorization_header: str | None):
    if not authorization_header:
        return None

    if not authorization_header.lower().startswith("bearer "):
        return None

    return authorization_header.split(" ", 1)[1].strip() or None

def get_embedding(text):
    res = requests.post(OLLAMA_EMBED_URL, json={"model": "nomic-embed-text", "prompt": text})
    return res.json()["embedding"]

@app.post("/chat")
async def chat(
    payload: ChatPayload,
    authorization: str | None = Header(default=None),
    x_guest_token: str | None = Header(default=None),
):
    prompt = payload.prompt
    token = extract_bearer_token(authorization)
    user = get_user_by_session(token) if token else None

    guest_usage = None
    if not user:
        if not x_guest_token:
            raise HTTPException(status_code=401, detail="Missing auth session or guest session.")

        guest_session = get_guest_session(x_guest_token)
        if not guest_session:
            raise HTTPException(status_code=401, detail="Invalid guest session token.")

        if guest_session["used_messages"] >= GUEST_MESSAGE_LIMIT:
            raise HTTPException(status_code=429, detail="Guest message limit reached.")

    # 1. Convert the user's question into a vector
    question_vector = get_embedding(prompt)
    
    # 2. Search ChromaDB for the 2 most relevant code snippets
    results = collection.query(
        query_embeddings=[question_vector],
        n_results=2
    )
    
    # 3. Build the context for the AI
    context_code = ""
    if results['documents'][0]:
        for idx, doc in enumerate(results['documents'][0]):
            filename = results['metadatas'][0][idx]['filename']
            context_code += f"\n--- From {filename} ---\n{doc}\n"

    # 4. Give everything to the Code-God model
    full_prompt = f"Context Code:\n{context_code}\n\nUser Question: {prompt}"
    
    payload = {
        "model": "code-god",
        "prompt": full_prompt,
        "stream": False
    }
    
    response = requests.post(OLLAMA_GENERATE_URL, json=payload)
    ai_response = response.json()

    if user:
        with get_db_connection() as connection:
            connection.execute(
                "INSERT INTO chat_messages (id, user_id, role, text, created_at) VALUES (?, ?, ?, ?, ?)",
                (uuid4().hex, user["id"], "user", prompt, datetime.now(timezone.utc).isoformat()),
            )
            connection.execute(
                "INSERT INTO chat_messages (id, user_id, role, text, created_at) VALUES (?, ?, ?, ?, ?)",
                (
                    uuid4().hex,
                    user["id"],
                    "assistant",
                    ai_response.get("response", ""),
                    datetime.now(timezone.utc).isoformat(),
                ),
            )
    else:
        guest_usage = consume_guest_message(x_guest_token)
        if guest_usage is None:
            raise HTTPException(status_code=401, detail="Invalid guest session token.")
        if guest_usage["limitReached"] and guest_usage["usedMessages"] > GUEST_MESSAGE_LIMIT:
            raise HTTPException(status_code=429, detail="Guest message limit reached.")

    response_payload = {
        **ai_response,
        "guest": guest_usage,
    }
    return response_payload


@app.post("/guest/session")
async def guest_session_create():
    return create_guest_session()


@app.post("/guest/session/status")
async def guest_session_status(payload: GuestSessionPayload):
    session = get_guest_session(payload.token)
    if not session:
        raise HTTPException(status_code=404, detail="Guest session not found.")

    used_messages = session["used_messages"]
    return {
        "token": session["token"],
        "usedMessages": used_messages,
        "remainingMessages": max(GUEST_MESSAGE_LIMIT - used_messages, 0),
        "limitReached": used_messages >= GUEST_MESSAGE_LIMIT,
    }


@app.post("/auth/signup")
async def signup(payload: AuthPayload):
    normalized_email = normalize_email(payload.email)

    with get_db_connection() as connection:
        existing_user = connection.execute(
            "SELECT id FROM users WHERE email = ?",
            (normalized_email,),
        ).fetchone()

        if existing_user:
            raise HTTPException(status_code=409, detail="An account with this email already exists.")

        user_id = uuid4().hex
        salt = uuid4().hex
        created_at = datetime.now(timezone.utc).isoformat()
        connection.execute(
            """
            INSERT INTO users (id, name, email, password_salt, password_hash, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                user_id,
                (payload.name or "").strip() or normalized_email.split("@")[0],
                normalized_email,
                salt,
                hash_password(payload.password, salt),
                created_at,
            ),
        )

    with get_db_connection() as connection:
        user = connection.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()

    token = create_session(user_id)
    return {"user": {**serialize_user(user), "token": token}}


@app.post("/auth/login")
async def login(payload: AuthPayload):
    normalized_email = normalize_email(payload.email)

    with get_db_connection() as connection:
        user = connection.execute("SELECT * FROM users WHERE email = ?", (normalized_email,)).fetchone()

    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    if hash_password(payload.password, user["password_salt"]) != user["password_hash"]:
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    token = create_session(user["id"])
    return {"user": {**serialize_user(user), "token": token}}


@app.get("/auth/me")
async def me(authorization: str | None = Header(default=None)):
    token = extract_bearer_token(authorization)
    if not token:
        raise HTTPException(status_code=401, detail="Missing session token.")

    user = get_user_by_session(token)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid session token.")

    return {"user": serialize_user(user), "token": token}


@app.get("/chat/history")
async def chat_history(authorization: str | None = Header(default=None), limit: int = 20):
    token = extract_bearer_token(authorization)
    if not token:
        raise HTTPException(status_code=401, detail="Missing session token.")

    user = get_user_by_session(token)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid session token.")

    with get_db_connection() as connection:
        rows = connection.execute(
            """
            SELECT id, role, text, created_at
            FROM chat_messages
            WHERE user_id = ?
            ORDER BY created_at DESC
            LIMIT ?
            """,
            (user["id"], limit),
        ).fetchall()

    return {
        "messages": [
            {
                "id": row["id"],
                "role": row["role"],
                "text": row["text"],
                "createdAt": row["created_at"],
            }
            for row in reversed(rows)
        ]
    }