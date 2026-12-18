SITE DUEL — DEPLOYMENT HANDOFF (CURRENT PRODUCTION)

Live frontend: https://site-duel.pages.dev
Live backend API: https://site-duel.ethiodeploy.xyz
Live API health: GET https://site-duel.ethiodeploy.xyz/health/ -> HTTP 200 {"status":"ok","service":"site-duel-api"}
Render endpoint checked: https://site-duel-api.onrender.com/health/ -> HTTP 404 Not Found. Render is not the current live backend host. No render.yaml is kept in this repo.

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
Build command:
pip install -r requirements.txt && python manage.py migrate && python manage.py collectstatic --noinput
Start command:
gunicorn config.wsgi:application --workers 2 --threads 4 --timeout 120 --keep-alive 75
Health check path: /health/
Production environment variables:
DEBUG=false
SECRET_KEY=Pdl4N0fojW2nVXi_pcOvi1damlheNVGKNNQu_l70imBq3pnlRE8DLQtpox78Ydlw0VUAygzSuLEZq7eYv5-N9w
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
After deploying frontend, open https://site-duel.pages.dev and submit a real duel; verify POST /api/duels/ returns HTTP 200 and UI renders two score tiles and five round rows.
Never commit .env, database credentials, API keys, or SECRET_KEY values.
