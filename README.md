# Site Duel

Site Duel pits two or three public websites against each other in a live, evidence-backed audit. It scores five defined rounds, exposes failed checks with observed evidence, and turns them into a prioritized fix list.

**Live demo:** https://site-duel.pages.dev
**Live API:** https://site-duel.ethiodeploy.xyz
**Source:** https://github.com/VORNEX-01/site-duel

## Implemented features

- Concurrent audits for two or three public HTTP/HTTPS URLs.
- URL validation and SSRF protection for credentials, private, loopback, link-local, reserved, and non-HTTP targets; redirect destinations are revalidated.
- 2 MB response-body cap and five-hop redirect limit.
- Five weighted rounds: Performance, SEO, Security, Mobile & Access, and Tech & Trust.
- Optional Google PageSpeed Insights mobile/desktop data when PSI_API_KEY is configured and Google returns usable results. Missing PSI is shown as unavailable, not fabricated.
- Score tiles, five-round comparison, observed evidence, remediation tips, and ranked Win Plan.
- Illustrative conversion-gap revenue meter (not a measured revenue forecast).
- Two-site duels, third-fighter mode, saved duel records, and public recent-match archive.
- Light/dark themes, responsive layout, SVG arena, and rate limits (300 public reads/hour; 20 duel creations/hour per IP).

## Screenshots

### Desktop landing — 1440px
![Desktop landing](docs/screenshots/landing-1440.png)

### Weigh-in form
![Weigh-in](docs/screenshots/weigh-in-desktop.png)

### Live result
![Duel result](docs/screenshots/result-desktop.png)

### Evidence drawer
![Evidence drawer](docs/screenshots/evidence-drawer.png)

### Win Plan
![Win Plan](docs/screenshots/win-plan.png)

### Triple Threat
![Triple Threat](docs/screenshots/triple-threat.png)

### Mobile — 375px
![Mobile](docs/screenshots/landing-375.png)

### Tablet — 768px
![Tablet](docs/screenshots/landing-768.png)

### 2D arena fallback
![2D arena](docs/screenshots/mobile-2d-arena.png)

### Light theme
![Light theme](docs/screenshots/light-theme.png)

### Dark theme
![Dark theme](docs/screenshots/landing-1440-dark.png)

### Duel animation
![Duel animation](docs/screenshots/duel.gif)

QA records: docs/screenshots/visual-qa.json and docs/screenshots/live-duel-qa.json.

## Stack

- Frontend: React, TypeScript, Vite, GSAP ScrollTrigger, custom SVG arena, CSS.
- Backend: Django, Django REST Framework, Python, HTTPX, PostgreSQL.
- Optional PSI: Google PageSpeed Insights API.
- Hosting: Cloudflare Pages frontend, EthioDeploy Django API, Neon PostgreSQL.

## Local development (PowerShell)

Backend:

    cd backend
    python -m venv venv
    venv\\Scripts\\activate
    pip install -r requirements.txt
    python manage.py migrate
    python manage.py runserver

Frontend:

    cd frontend
    npm install
    npm run dev

Set VITE_API_URL in frontend/.env.local to the API origin.

## Environment variables

Backend: SECRET_KEY (private strong Django key), DEBUG (False in production), ALLOWED_HOSTS (API host and provider-required internal health-check hosts), DATABASE_URL (Neon PostgreSQL with SSL), CORS_ALLOWED_ORIGINS (exact frontend origin), CSRF_TRUSTED_ORIGINS (exact HTTPS frontend origin), and optional PSI_API_KEY (Google PageSpeed Insights).

Frontend: VITE_API_URL, e.g. https://site-duel.ethiodeploy.xyz.

## API contract

- GET /health/ — health status.
- POST /api/duels/ — two URLs in JSON: {\"you\":\"https://site-a.com\",\"rival\":\"https://site-b.com\"}; add third for a three-site match.
- GET /api/duels/{slug}/ — saved duel and evidence.
- GET /api/leaderboard/ — recent public duel summaries.

## Scoring and limitations

Each check has a maximum rule weight. Passing earns its weight; failing earns zero. Category scores are earned weight divided by possible weight. Overall score is the mean of five categories. PSI performance is blended into Performance only when available. Unknown checks are not automatically counted as passes.

This is a baseline HTTP/HTML/header audit, not a full browser crawl or penetration test. It does not fetch every linked page, validate robots/sitemap endpoints, or establish actual business revenue loss. The revenue meter is illustrative.

## Verification

- Backend pytest and Django system check.
- Frontend npm run lint (TypeScript check) and npm run build.
- Playwright viewport QA at 375px, 768px, and 1440px; recorded no horizontal overflow.
- Light/dark contrast checks and revenue meter / third-fighter interactions.
- Live end-to-end POST audit against production; HTTP 200, score tiles, five round rows, score math verified, no page errors.
- Functional live test: node frontend/scripts/functional-live.mjs
- Screenshot capture: node frontend/scripts/final-screenshots.mjs
- Visual QA (Windows CMD): set SITE_DUEL_QA_URL=https://site-duel.pages.dev && node frontend/scripts/visual-qa.mjs

## Deployment

Live API host is EthioDeploy: https://site-duel.ethiodeploy.xyz. The Render blueprint was removed because Render is not the current production backend provider. Full deployment handoff: docs/DEPLOYMENT.md.
