SITE DUEL — DEPLOYMENT HANDOFF

Live frontend: https://site-duel.pages.dev
Live backend API: https://site-duel.ethiodeploy.xyz
Health check: GET https://site-duel.ethiodeploy.xyz/health/

## 1) Neon PostgreSQL

Use a pooled PostgreSQL connection with SSL enabled.

Environment variable:
DATABASE_URL=postgresql://<USER>:<PASSWORD>@<POOLER_HOST>/<DATABASE>?sslmode=require

Keep the real database credentials in the hosting provider's secret environment settings. Never commit them.

## 2) EthioDeploy backend

Service: site-duel-api
Repository: https://github.com/VORNEX-01/site-duel
Branch: main
Root directory: backend
Runtime: Python 3.12

The repository's backend/nixpacks.toml is the source of truth for build and start commands:
- Setup: Python 3.12 and uv
- Install: uv pip install --system -r requirements.txt
- Build: python manage.py migrate, then python manage.py collectstatic --noinput
- Start: Gunicorn using config/gunicorn.conf.py, bound to 0.0.0.0:$PORT

Required environment variables:
DEBUG=false
SECRET_KEY=<PRIVATE GENERATED DJANGO KEY>
ALLOWED_HOSTS=site-duel.ethiodeploy.xyz,.ethiodeploy.internal
DATABASE_URL=<NEON POOLED POSTGRESQL URL>
CORS_ALLOWED_ORIGINS=https://site-duel.pages.dev
CSRF_TRUSTED_ORIGINS=https://site-duel.pages.dev
PSI_API_KEY=<OPTIONAL GOOGLE PAGESPEED INSIGHTS KEY>

For a fresh database, run the idempotent showcase seed command once:
python manage.py seed_demo

Do not place actual secrets in this document or in Git. Rotating SECRET_KEY invalidates existing Django signing sessions.

## 3) Cloudflare Pages frontend

Project: site-duel
Repository: VORNEX-01/site-duel
Production branch: main
Root directory: frontend
Framework: Vite
Build command: npm run build
Output directory: dist
Node: 22.x

Environment variable:
VITE_API_URL=https://site-duel.ethiodeploy.xyz

## 4) Release verification

After backend deployment:
- GET /health/ returns HTTP 200.
- POST /api/jobs/ accepts a valid audit request and returns HTTP 202.
- Job status reaches complete and contains the five audit rounds.
- SSE events stream progress; frontend polling remains available as fallback.

After frontend deployment:
- Open https://site-duel.pages.dev.
- Run a two-site audit and confirm both scorecards and the five-round comparison render.
- Test the three-site flow, evidence drawer, Win Plan, PDF report, social card, and SVG badge.

Do not report a release as production-verified until these live checks pass.
