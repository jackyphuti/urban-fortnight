# Quick Deployment Checklist

## Pre-Deployment

- [ ] Code is committed to GitHub (`https://github.com/jackyphuti/urban-fortnight.git`)
- [ ] Frontend build passes: `npm run build` in `local-ai-agent/frontend`
- [ ] Backend is Python 3.11 compatible
- [ ] `.gitignore` includes `node_modules`, `dist`, `venv`, `__pycache__`, `*.db`
- [ ] `requirements.txt` is in `local-ai-agent/backend/`
- [ ] `Dockerfile` is in `local-ai-agent/backend/`
- [ ] `.dockerignore` is in `local-ai-agent/backend/`

## Deploy Backend to Railway (Paid Tier)

1. [ ] Go to https://railway.app
2. [ ] Log in with GitHub account
3. [ ] Click "Create Project" → "Deploy from GitHub repo"
4. [ ] Select `jackyphuti/urban-fortnight`
5. [ ] Click "Deploy Now"
6. [ ] Set root directory: `local-ai-agent/backend`
7. [ ] Railway auto-detects Dockerfile
8. [ ] Wait for build to complete (~3-5 minutes)
9. [ ] Go to "Settings" → find public URL
10. [ ] Copy the URL (looks like `https://nexus-backend-production.up.railway.app`)

## Deploy Frontend to Cloudflare Pages

1. [ ] Go to https://pages.cloudflare.com
2. [ ] Log in (create free account if needed)
3. [ ] Click "Connect to Git" → authorize GitHub
4. [ ] Select `urban-fortnight` repo
5. [ ] Set build command: `cd local-ai-agent/frontend && npm run build`
6. [ ] Set output directory: `local-ai-agent/frontend/dist`
7. [ ] Add environment variable:
       - Key: `VITE_API_BASE_URL`
       - Value: `https://your-railway-url.up.railway.app` (from step 10 above)
8. [ ] Click "Save and Deploy"
9. [ ] Wait for build (~2-3 minutes)
10. [ ] Get your `.pages.dev` URL from deployment preview

## Integration Test

1. [ ] Visit your Cloudflare Pages URL
2. [ ] Click "Try Demo"
3. [ ] Send a message
4. [ ] Verify response comes from Railway backend (not localhost)
5. [ ] Create an account
6. [ ] Log in
7. [ ] Check chat history loads

## Troubleshooting

**Frontend shows "Connection error"**
- Verify `VITE_API_BASE_URL` is set in Cloudflare Pages
- Check Railway backend logs for errors

**Railway deployment fails**
- Confirm Dockerfile is in `local-ai-agent/backend/`
- Verify `requirements.txt` exists
- Check Railway logs for specific errors

**Backend is slow or crashes**
- Upgrade to Railway paid plan (free tier 2GB is too small for Ollama)
- Check memory usage in Railway dashboard

---

## Estimated Costs

- **Cloudflare Pages**: $0/month (free forever)
- **Railway**: $7-10/month (paid tier with 8GB RAM)
- **Total**: ~$7-10/month

---

## Next Steps (Optional)

- Set up error tracking (Sentry, LogRocket)
- Add email notifications for Railway alerts
- Configure custom domain (both Cloudflare and Railway support this)
- Add database persistence (PostgreSQL addon in Railway)
- Set up analytics with PostHog or Mixpanel

