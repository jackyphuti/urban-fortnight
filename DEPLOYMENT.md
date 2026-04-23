# Deployment Guide: Cloudflare Pages + Railway

This guide walks you through deploying the Nexus AI app with frontend on Cloudflare Pages and backend on Railway.

## Part 1: Frontend on Cloudflare Pages

### Prerequisites
- GitHub account with [jackyphuti/urban-fortnight](https://github.com/jackyphuti/urban-fortnight) repo
- Cloudflare account (free)

### Steps

1. **Go to Cloudflare Pages**
   - Visit https://pages.cloudflare.com
   - Click "Connect to Git"

2. **Authorize GitHub**
   - Select your GitHub account
   - Authorize Cloudflare

3. **Select Repository**
   - Find `urban-fortnight`
   - Click "Connect"

4. **Configure Build**
   - Framework: None (manual setup)
   - Build command: `cd local-ai-agent/frontend && npm run build`
   - Build output directory: `local-ai-agent/frontend/dist`
   - Root directory: `/`

5. **Environment Variables**
   - Add: `VITE_API_BASE_URL` = `https://your-railway-backend-url.up.railway.app`
   - (You'll get the Railway URL after deploying the backend)

6. **Deploy**
   - Click "Save and Deploy"
   - Cloudflare assigns you a free `.pages.dev` subdomain
   - Frontend is live!

---

## Part 2: Backend on Railway

### Prerequisites
- Railway account (free, https://railway.app)
- GitHub account with the repo pushed

### Important: Ollama Limitation
Railway's free tier has **2GB memory**. Ollama with `code-god` model will be too large for free tier. 

**Two options:**
1. **Upgrade to paid plan** ($5-10/month) for 8GB RAM to run full Ollama
2. **Replace Ollama with Hugging Face API** (requires API key, charges per inference)

For now, this guide assumes **paid Railway plan** so you can run Ollama.

### Steps

1. **Go to Railway**
   - Visit https://railway.app
   - Log in with GitHub

2. **Create New Project**
   - Click "Create Project"
   - Select "Deploy from GitHub repo"

3. **Select Repository**
   - Find `urban-fortnight`
   - Click "Deploy Now"

4. **Configure Service**
   - Name: `nexus-backend`
   - Root: `local-ai-agent/backend`
   - Railway auto-detects Python + Dockerfile

5. **Set Environment Variables**
   - `PORT` = `8000`
   - `OLLAMA_API_HOST` = `http://localhost:11434` (if running locally)
   - Add any other env vars your backend needs

6. **Deploy**
   - Railway builds and deploys automatically
   - You get a public URL like: `https://nexus-backend-production.up.railway.app`

7. **Copy Backend URL**
   - Go back to Cloudflare Pages
   - Update `VITE_API_BASE_URL` environment variable with your Railway backend URL
   - Redeploy frontend

---

## Part 3: Connect Frontend to Backend

1. **Get your Railway backend URL**
   - In Railway dashboard, go to your backend service
   - Find the public URL (looks like `https://your-app-production.up.railway.app`)

2. **Update Frontend Environment**
   - In Cloudflare Pages project settings
   - Environment variables
   - Set `VITE_API_BASE_URL` = your Railway URL

3. **Trigger Redeploy**
   - Push a commit to `main` or manually trigger deployment in Cloudflare
   - Frontend now uses your live backend

---

## Part 4: Test the Integration

1. Visit your Cloudflare Pages URL
2. Try signing up or logging in
3. Send a chat message
4. Check that it's hitting your Railway backend (not localhost)

---

## Troubleshooting

### Frontend shows "Connection error"
- Check that `VITE_API_BASE_URL` is set correctly in Cloudflare Pages
- Verify Railway backend is running (check Railway logs)
- Make sure CORS is enabled on backend (FastAPI middleware allows all origins)

### Railway backend out of memory
- Upgrade to paid plan for more memory
- Or replace Ollama with a lighter API (Hugging Face, OpenAI, etc.)

### Railway logs show "Port already in use"
- Railway handles port binding automatically; no config needed

---

## Next Steps

- **Monitor**: Set up error tracking (Sentry, LogRocket)
- **Database**: Currently uses SQLite in Railway (ephemeral). For persistence, add a PostgreSQL database in Railway
- **Model Updates**: Manage Ollama models through environment or separate deployment

---

## Cost Estimate

- **Cloudflare Pages**: Free forever
- **Railway Backend**: 
  - Free tier (2GB): $0/month (but too small for Ollama)
  - Pro tier (8GB): ~$7/month
- **Total**: ~$7/month for a fully hosted solution
