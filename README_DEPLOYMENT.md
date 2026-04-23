# 🚀 Deployment Guide for Nexus AI

Your app is ready to deploy! Here are the three main documents:

## 📋 Quick Reference

**Start here**: [DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md)
- Step-by-step checklist for deploying to Cloudflare + Railway
- Estimated time: 20-30 minutes
- Costs: $0-10/month

## 📖 Detailed Deployment Guide

**Full instructions**: [DEPLOYMENT.md](DEPLOYMENT.md)
- Complete walkthrough for Cloudflare Pages (frontend)
- Complete walkthrough for Railway (backend)
- Troubleshooting section
- Architecture notes

## 🛠️ Backend Setup Notes

**Backend-specific setup**: [local-ai-agent/backend/RAILWAY_SETUP.md](local-ai-agent/backend/RAILWAY_SETUP.md)
- What Railway will auto-detect
- Ollama memory requirements
- Local Docker testing
- Environment variables

---

## 🎯 Quick Start

### Option A: Use the Checklist (Recommended)
1. Open [DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md)
2. Follow each checkbox
3. Done!

### Option B: Read the Full Guide
1. Open [DEPLOYMENT.md](DEPLOYMENT.md)
2. Read Part 1: Frontend on Cloudflare Pages
3. Read Part 2: Backend on Railway
4. Follow the steps
5. Test the integration (Part 4)

---

## ⚠️ Important Notes

### Ollama & Memory
Your backend runs Ollama which needs **8GB+ RAM**:
- ❌ Railway **Free** tier (2GB) = **NOT ENOUGH**
- ✅ Railway **Paid** tier (8GB) = **REQUIRED** (~$7/month)

### Deployment Costs
| Service | Cost | Notes |
|---------|------|-------|
| Cloudflare Pages | Free | Frontend hosting |
| Railway Paid | ~$7/month | Backend + Ollama + DB |
| **Total** | **~$7/month** | Very affordable! |

### What Gets Deployed
- **Frontend** → Cloudflare Pages (static SPA)
- **Backend** → Railway (Docker container with FastAPI + Ollama + ChromaDB)
- **Database** → SQLite in Railway (can upgrade to PostgreSQL later)

---

## ✅ Prerequisites

Before deploying:
1. Code pushed to GitHub (`jackyphuti/urban-fortnight`)
2. Cloudflare account (free)
3. Railway account with paid plan ($7/month minimum)

---

## 🆘 Get Help

If something goes wrong:
1. Check **Troubleshooting** section in [DEPLOYMENT.md](DEPLOYMENT.md)
2. View Railway logs: Railway dashboard → Your project → Logs
3. View Cloudflare logs: Cloudflare Pages dashboard → Deployments

---

## 📊 Files Used During Deployment

- ✅ `local-ai-agent/backend/Dockerfile` - Builds backend container
- ✅ `local-ai-agent/backend/requirements.txt` - Python dependencies
- ✅ `local-ai-agent/backend/.dockerignore` - Excludes build files
- ✅ `local-ai-agent/frontend/package.json` - Frontend build config
- ✅ `local-ai-agent/frontend/.env.production` - Production env vars
- ✅ `local-ai-agent/frontend/vite.config.js` - Frontend build tool

Everything is ready. Let's deploy! 🎉
