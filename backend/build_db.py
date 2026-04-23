import chromadb
import requests
import os

# 1. Initialize the local database folder
client = chromadb.PersistentClient(path="./project_database")
collection = client.get_or_create_collection(name="my_codebase")

OLLAMA_EMBED_URL = "http://localhost:11434/api/embeddings"

def get_embedding(text):
    """Asks Ollama to convert text into a vector using nomic-embed-text"""
    response = requests.post(OLLAMA_EMBED_URL, json={
        "model": "nomic-embed-text",
        "prompt": text
    })
    return response.json()["embedding"]

def ingest_folder(folder_path):
    """Reads all .py and .js files in a folder and adds them to ChromaDB"""
    doc_id = 0
    for root, dirs, files in os.walk(folder_path):
        for file in files:
            if file.endswith(('.py', '.js', '.jsx', '.cpp', '.cs')):
                file_path = os.path.join(root, file)
                
                with open(file_path, 'r', encoding='utf-8') as f:
                    content = f.read()
                    
                    # In a real app, you'd split this into smaller chunks
                    # For now, we embed the whole file
                    embedding = get_embedding(content)
                    
                    collection.add(
                        documents=[content],
                        embeddings=[embedding],
                        metadatas=[{"filename": file_path}],
                        ids=[f"doc_{doc_id}"]
                    )
                    print(f"Added {file} to database.")
                    doc_id += 1

# Replace this with the path to a folder you want the AI to learn
# E.g., the folder for your TikTok clone or GBV app backend
target_folder = "C:\\Program Files (x86)\\YourApp" 
ingest_folder(target_folder)
print("Database build complete!")