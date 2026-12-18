SITE DUEL — DEPLOYMENT HANDOFF (CURRENT PRODUCTION)

Live frontend: https://site-duel.pages.dev
Live backend API: https://site-duel.ethiodeploy.xyz
Live API health: GET https://site-duel.ethiodeploy.xyz/health/ -> HTTP 200 {"status":"ok","service":"site-duel-api"}
Render endpoint checked: https://site-duel-api.onrender.com/health/ -> HTTP 404 Not Found. Render is not the current live backend host. No render.yaml is kept in this repo.

Release deployment status (checked after commit 72f5c05 was pushed):
The production frontend still returned the previous bundle, and the production API health endpoint returned HTTP 200 but POST /api/jobs/ returned an HTML 404. This means the new release has NOT been confirmed live yet. The authenticated EthioDeploy CLI account lists only asterloom-27, and the authenticated Cloudflare account has no site-duel Pages project, so this session cannot trigger those existing deployments directly. Do not mark live end-to-end or cold-start QA complete until the correct deployment owner/project is linked and the new release is deployed.

1) NEON POSTGRESQL
Project: site-duel-db
Region: Frankfurt
Database: site_duel
Database role/user: site_duel_user
Connection type: pooled connection string, SSL required
Environment variable:
DATABASE_URL=postgresql://site_duel_user:<NEON_PASSWORD>@<NEON_POOLER_HOST>/site_duel?sslmode=require
Replace placeholders with the real Neon pooled connection values; do not publish or commit the actual password/host credentials.

2) ETHIODEPLOY BACKEND
Service: site-duel-api
Repository: https://github.com/VORNEX-01/site-duel
Branch: main
Root directory: backend
Runtime: Python 3.12.10
Build/install command (Nixpacks):
pip install -r requirements.txt
Start command (migrate, idempotent real showcase seed, collectstatic, and Gunicorn boot-recovery hook):
python manage.py migrate && python manage.py seed_demo && python manage.py collectstatic --noinput && gunicorn config.wsgi:application --config config/gunicorn.conf.py --bind 0.0.0.0:$PORT --workers 2 --threads 4 --timeout 120 --keep-alive 75
Health check path: /health/
Production environment variables:
DEBUG=false
SECRET_KEY=<SET THE PRIVATE GENERATED KEY FROM THE RELEASE HANDOFF; NEVER COMMIT IT>
ALLOWED_HOSTS=site-duel.ethiodeploy.xyz,.ethiodeploy.internal
DATABASE_URL=<Neon pooled PostgreSQL URL from section 1>
CORS_ALLOWED_ORIGINS=https://site-duel.pages.dev
CSRF_TRUSTED_ORIGINS=https://site-duel.pages.dev
PSI_API_KEY=<optional Google PageSpeed Insights API key; blank means PSI data is unavailable, not fabricated>
Important: the SECRET_KEY above is a newly generated strong key for this handoff. It is not confirmed as the current live service key. Set it in EthioDeploy only if intentionally rotating the production Django key; changing it invalidates existing Django signing sessions.

3) CLOUDFLARE PAGES FRONTEND
Project name: site-duel
Repository: VORNEX-01/site-duel
Production branch: main
Root directory: frontend
Framework/build: Vite
Build command: npm run build
Build output directory: dist
Node version: 22.16.0
Environment variable:
VITE_API_URL=https://site-duel.ethiodeploy.xyz

4) DEPLOY CHECKS
After deploying backend, confirm https://site-duel.ethiodeploy.xyz/health/ returns HTTP 200.
After deploying frontend/backend, open https://site-duel.pages.dev and submit a duel; POST /api/jobs/ should return 202, the job status should reach complete, and the UI should render two score tiles plus five round rows. Confirm SSE events and polling fallback both deliver real check progress.
Never commit .env, database credentials, API keys, or SECRET_KEY values.
