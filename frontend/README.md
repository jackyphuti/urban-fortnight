# Nexus AI Frontend

This is a React + Vite frontend for the Nexus AI app.

## Local Run

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```

## Environment Variables

The frontend reads the backend URL from:

- `VITE_API_BASE_URL`

Default fallback (if not set):

- `http://localhost:8000`

### Example

```env
VITE_API_BASE_URL=https://your-api-domain.com
```

## Deploy Web App (Vercel)

1. Push this repository to GitHub.
2. Import the `frontend` folder as a Vercel project.
3. In project settings, set:
	- `VITE_API_BASE_URL` = your deployed backend URL.
4. Build command: `npm run build`
5. Output directory: `dist`

`vercel.json` is already included for SPA route fallback.

## Deploy Web App (Netlify)

1. Connect your repository in Netlify.
2. Set base directory to `frontend`.
3. Build command: `npm run build`
4. Publish directory: `dist`
5. Add environment variable:
	- `VITE_API_BASE_URL` = your deployed backend URL.

`netlify.toml` is already included for build config and SPA redirects.
