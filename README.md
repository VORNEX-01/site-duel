# Site Duel

Site Duel is an evidence-based website audit arena. Enter two or three public URLs, compare five scored rounds, inspect failed checks, and get a ranked remediation plan.

- **Live frontend:** https://site-duel.pages.dev
- **Live API:** https://site-duel.ethiodeploy.xyz
- **Repository:** https://github.com/VORNEX-01/site-duel

## Implemented

- Concurrent, real HTTP/HTML/header audits for two or three public websites.
- Five weighted audit rounds: Performance, SEO, Security, Mobile & Access, and Tech & Trust.
- Optional Google PageSpeed Insights mobile/desktop metrics; unavailable PSI is explicitly reported, never invented.
- URL validation and SSRF controls for non-HTTP schemes, URL credentials, private/loopback/link-local/reserved IPs, DNS answers containing private addresses, and redirect targets revalidated at every hop.
- 12-second origin request timeout, five redirect hops maximum, and a hard 2 MB streamed response-body limit.
- API error responses use JSON for DRF errors, custom 404 and 500 responses, and a frontend JSON/content-type guard with up to three retries and backoff.
- Health endpoint ping on page load and a designed “Warming up the arena” recovery message instead of leaking JSON parsing errors.
- Persisted audit-job state in PostgreSQL, in-process worker pool, real per-check progress events, Server-Sent Events plus frontend polling fallback. Running jobs are marked failed on Gunicorn master startup after an interrupted process restart.
- Full-screen weigh-in with two sides, five measured bars per side, live check log, slab progress, reduced-motion support, and real progress only.
- Lazy-loaded React Three Fiber + drei desktop arena, DPR capped at 1.5, off-screen render pause, and SVG fallback for mobile, reduced motion, or unavailable WebGL.
- Score tiles, five-round comparison, evidence drawer accessible from scorecard rows, and concrete failed-check remediation.
- Win Plan sorted by impact/effort, with score gain calculated from each rule's exact weight and a “FLIPS THE DUEL” indicator when a single fix can overcome the current score gap.
- Illustrative revenue-at-risk meter. It is a scenario calculation, not a measured revenue forecast.
- Three idempotently seeded real showcase duels (python manage.py seed_demo) for a non-empty public home arena.
- Public upset leaderboard ordered by score margin; user audits enter it only when the opt-in checkbox is selected.
- Local rematch history with five-round score sparklines.
- Triple Threat podium for three-site matches.
- Ctrl+K command palette, / to focus the first URL input, Alt+1–4 section shortcuts, Escape to close palette, and persisted light/dark theme.
- Server-rendered share HTML with Open Graph and Twitter meta tags per duel, Pillow 1200×630 OG card, branded PDF report, and embeddable SVG badge.
- API rate limits: 300 public requests/hour and 20 duel creation/job requests/hour per client IP.

## Screenshots / production UI reference

### Desktop landing — 1440px
![Desktop landing](docs/screenshots/landing-1440.png)

### Live weigh-in
![Real check progress](docs/screenshots/weigh-in-desktop.png)

### Audit result and score tiles
![Duel result](docs/screenshots/result-desktop.png)

### Evidence drawer
![Evidence drawer](docs/screenshots/evidence-drawer.png)

### Prioritized Win Plan
![Win Plan](docs/screenshots/win-plan.png)

### Triple Threat podium
![Three-site result](docs/screenshots/triple-threat.png)

### Mobile — 375px
![Mobile layout](docs/screenshots/landing-375.png)

### Tablet — 768px
![Tablet layout](docs/screenshots/landing-768.png)

### SVG arena fallback
![2D fallback](docs/screenshots/mobile-2d-arena.png)

### Light theme
![Light theme](docs/screenshots/light-theme.png)

### Dark theme
![Dark theme](docs/screenshots/landing-1440-dark.png)

### Arena sequence
![Duel animation](docs/screenshots/duel.gif)

## Stack and service structure

- Frontend: React, TypeScript, Vite, GSAP ScrollTrigger, React Three Fiber, drei, custom SVG and CSS.
- Backend: Django, Django REST Framework, Python, HTTPX, PostgreSQL, Pillow, ReportLab.
- backend/duels/services/audit/: URL fetching/SSRF checks, PSI integration, audit runner.
- backend/duels/services/scoring.py: weighted category and overall scoring.
- backend/duels/services/impact.py: conversion-gap and score-gain model.
- backend/duels/services/jobs/runner.py: persisted job pipeline and worker orchestration.
- backend/duels/audit.py and backend/duels/jobs.py are compatibility re-exports only; duplicate real_api/real_audit scripts have been removed.

## API

- GET /health/ — JSON health response.
- POST /api/jobs/ — start audit job; accepts you, rival, optional third, and optional public: true.
- GET /api/jobs/{uuid}/ — persisted job state, progress, result or error.
- GET /api/jobs/{uuid}/events/ — SSE progress and completion events.
- POST /api/duels/ — legacy synchronous duel API.
- GET /api/duels/{slug}/ — saved duel result.
- GET /api/leaderboard/ — public opt-in duels sorted by biggest score margin.
- GET /share/{slug}/ — server-rendered share page and OG/Twitter metadata.
- GET /api/duels/{slug}/og.png — 1200×630 share image.
- GET /api/duels/{slug}/report.pdf — branded report download.
- GET /api/duels/{slug}/badge.svg — embeddable result badge.

## Local development (PowerShell)

Backend:

    cd backend
    python -m venv venv
    venv\Scripts\activate
    pip install -r requirements.txt
    python manage.py migrate
    python manage.py seed_demo
    python manage.py runserver

Frontend:

    cd frontend
    npm install
    npm run dev

Set VITE_API_URL in frontend/.env.local to the backend origin.

## Environment variables

Backend:
- SECRET_KEY — strong private Django key; never commit.
- DEBUG — false in production.
- ALLOWED_HOSTS — API hostname and provider-required internal health-check hostnames.
- DATABASE_URL — Neon pooled PostgreSQL URL with SSL.
- CORS_ALLOWED_ORIGINS — exact frontend origin.
- CSRF_TRUSTED_ORIGINS — exact HTTPS frontend origin.
- PSI_API_KEY — optional Google PageSpeed Insights key.

Frontend:
- VITE_API_URL — API origin, e.g. https://site-duel.ethiodeploy.xyz.

## Scoring limits

Every rule has a maximum weight. Passing earns its weight; failing earns zero. Each category score is earned weight divided by possible weight; overall score is the mean of five categories. PSI performance is blended only when usable PSI data exists. The Win Plan's score-gain math uses rule weights and accounts for the PSI blend.

This is a baseline HTTP/HTML/header audit, not a full browser crawl or penetration test. It does not fetch every linked page, independently validate robots/sitemap endpoints, or establish a site's actual revenue loss. The revenue meter is illustrative.

## Verification

- Backend: python manage.py check, pytest — 47 passing.
- Python lint: Ruff (ruff check backend --select F --exclude '**/migrations/**').
- Frontend lint: Oxlint + TypeScript (npm run lint).
- Frontend production build: npm run build.
- Playwright: live job creation/status, real-check progress, 2-site and 3-site result contract, SSE progress/done, public opt-in leaderboard, PDF/OG PNG/SVG export endpoints, command palette, mobile SVG fallback, and no browser page errors.
- Viewports: 375px, 768px, 1440px; recorded no horizontal overflow.
- Contrast: automated WCAG AA text contrast scan in light and dark themes; no failures in recorded run.
- Visual backgrounds: no unintended solid black background detected on target headline/score/card text.
- Retry QA: simulated 502 HTML gateway response followed by 200 JSON; frontend recovers on retry.
- Screenshots and JSON QA records are under docs/screenshots/.

## Production release status

Commit 72f5c05 is pushed to origin/main and GitHub CI passed. At the last live check, the frontend still served the prior asset bundle; the live API health route returned HTTP 200, but POST /api/jobs/ returned an HTML 404. The new code is tested locally but is not yet confirmed deployed. The authenticated EthioDeploy and Cloudflare CLI accounts do not expose the existing production projects, so the release owner must deploy this commit before claiming live job/CORS/cold-start E2E completion.

## Deployment

Production frontend: Cloudflare Pages. Production Django API: EthioDeploy. Database: Neon PostgreSQL. The previous Render blueprint is removed because Render is not the live API host.

Complete settings and commands: docs/DEPLOYMENT.md.
