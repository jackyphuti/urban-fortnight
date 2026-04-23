FROM python:3.11-slim

WORKDIR /app

# Install system dependencies for ChromaDB and general build tools
RUN apt-get update && apt-get install -y \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Copy and install requirements
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend source
COPY main.py .

# Note: project_database will be created at runtime by ChromaDB
# If you have a pre-built database, uncomment and add it:
# COPY project_database/ ./project_database/

# Create directories for data persistence
RUN mkdir -p /app/project_database

# Expose port
EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/docs')" || exit 1

# Run FastAPI server
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
