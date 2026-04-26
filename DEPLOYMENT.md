# FounderAI Deployment

FounderAI is deployed as two services:

- Backend API: FastAPI on Render from the repository root
- Frontend: Next.js on Vercel from the `web` root directory

## Backend on Render

Use `render.yaml` or create a Web Service manually.

Manual settings:

- Root directory: repository root
- Runtime: Python
- Build command: `pip install -r requirements.txt`
- Start command: `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`
- Health check path: `/health`

Environment variables:

```env
DATABASE_URL=postgresql://postgres.[PROJECT-REF]:[YOUR-PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres
HF_TOKEN=hf_your_token_here
ENVIRONMENT=production
ALLOWED_ORIGINS=https://your-vercel-app.vercel.app
ALLOW_ADMIN_SIGNUP=false
ENABLE_PROTOTYPE_ENDPOINTS=false
PYTHON_VERSION=3.12.8
```

Use Supabase's **Session Pooler** connection string for Render. Do not use the direct `db.[PROJECT-REF].supabase.co:5432` URL on Render if it resolves to IPv6 and gives `Network is unreachable`.
Add these directly in Render's Environment tab. Render does not use your local `.env` file.

## Frontend on Vercel

Create a Vercel project with:

- Root directory: `web`
- Framework: Next.js
- Build command: `npm run build`
- Install command: `npm install`

Environment variable:

```env
NEXT_PUBLIC_API_BASE_URL=https://your-render-backend-url.onrender.com
```

Add this directly in Vercel's Environment Variables settings.

After Vercel gives you a domain, put that exact domain in Render's `ALLOWED_ORIGINS`.

## Important Security Notes

The current app is demo-ready, not public-production-ready. Before opening it to real users:

- Replace localStorage auth with real server-side sessions or JWTs.
- Enforce backend role checks on every private route.
- Create admin users through a protected process, not public signup.
- Move schema changes to migrations such as Alembic.
- Decide which founder/investor data should be public inside the platform.
