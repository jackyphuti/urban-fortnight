# Railway Backend Configuration

Railway auto-detects and deploys services based on:
- **Dockerfile** → Builds and runs your service
- **requirements.txt** → Installs Python dependencies
- **.dockerignore** → Excludes unnecessary files from build

## Important: Ollama & Memory Requirements

Your backend uses Ollama for embeddings and code generation. 

**Railway Free Tier**: 2GB memory ❌ (not enough)
**Railway Paid Tier**: 8GB+ memory ✅ (required for Ollama)

See **../DEPLOYMENT.md** for cost and alternative options.

## What Railway Will Do Automatically

1. Detect Dockerfile in this directory
2. Build Docker image using Python 3.11-slim
3. Install dependencies from requirements.txt
4. Run: `uvicorn main:app --host 0.0.0.0 --port 8000`
5. Expose port 8000 with health checks
6. Assign public URL (e.g., `https://nexus-backend-*.railway.app`)

## Environment Variables (Optional)

Set these in Railway dashboard if needed:

```
OLLAMA_HOST=http://localhost:11434  # If running Ollama elsewhere
ENVIRONMENT=production
```

## Database Persistence

- **SQLite**: Currently stored as `app.db` (ephemeral in Railway; lost on redeploy)
- **ChromaDB**: Stored in `project_database/` (ephemeral; rebuilds at startup)

For persistent storage, upgrade to Railway PostgreSQL add-on and update main.py.

## Testing Locally

```bash
# From local-ai-agent/backend directory
docker build -t nexus-backend .
docker run -p 8000:8000 nexus-backend
```

Visit http://localhost:8000/docs for API documentation.

## Deployment Steps

1. Go to https://railway.app
2. Create new project → Deploy from GitHub
3. Select urban-fortnight repo
4. Set root directory: `local-ai-agent/backend`
5. Railway auto-detects Dockerfile
6. Wait for deploy to complete
7. Copy public URL → Update frontend's VITE_API_BASE_URL

See **../DEPLOYMENT.md** for detailed instructions.
