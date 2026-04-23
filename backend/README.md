# Nexus AI Backend - Railway Deployment

This backend runs FastAPI + ChromaDB + Ollama for AI chat.

## Local Development

```bash
# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start Ollama (in another terminal)
ollama serve

# Run backend
python main.py
# or with uvicorn
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

## Railway Deployment

Railway will automatically:
1. Detect the `Dockerfile`
2. Build the Docker image
3. Deploy to a public URL
4. Assign environment variables

### Build Requirements

- Python 3.11+
- ~1GB+ disk space for ChromaDB
- ~2GB+ RAM for Ollama models (free tier may be too small)

### Environment Variables

Set these in Railway project settings:

```env
PORT=8000
# Optional: If using external Ollama
OLLAMA_HOST=http://localhost:11434
```

### Known Issues

**Ollama on Railway (Free Tier)**
- Free tier has 2GB RAM, which is usually insufficient for running Ollama + ChromaDB + FastAPI together
- Upgrade to paid Railway plan (~$7/month for 8GB) or use a lighter LLM API

**ChromaDB Persistence**
- Currently uses local SQLite in the container
- On Railway, this is ephemeral (data lost on redeploy)
- To persist, configure a PostgreSQL backend in Railway and set `CHROMA_DB_IMPL=duckdb` with PostgreSQL connection

### Building Locally for Testing

```bash
docker build -t nexus-backend .
docker run -p 8000:8000 nexus-backend
```

Visit http://localhost:8000/docs to see API documentation.

### Docs

- FastAPI: http://your-railway-url/docs
- OpenAPI spec: http://your-railway-url/openapi.json

### API Endpoints

- `POST /chat` - Send a message and get a response
- `POST /auth/signup` - Create account
- `POST /auth/login` - Log in
- `GET /auth/me` - Get current user (requires bearer token)
- `GET /chat/history` - Get chat history (requires bearer token)
- `POST /guest/session` - Create a guest demo session
- `POST /guest/session/status` - Check guest session status

See [../DEPLOYMENT.md](../DEPLOYMENT.md) for full setup instructions.
