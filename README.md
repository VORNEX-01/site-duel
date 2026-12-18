# Site Duel

**A competitive website audit arena.** Put two or three public websites head-to-head, compare measurable signals, and turn the gaps into a prioritized action plan.

<p align="center">
  <a href="https://site-duel.pages.dev"><strong>Open the live arena ↗</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/VORNEX-01/site-duel">Source code</a>
  &nbsp;·&nbsp;
  <a href="https://site-duel.ethiodeploy.xyz/health/">API health</a>
</p>

## The arena

The redesigned landing experience puts two live website concepts face-to-face in a full-viewport competitive stage. Animated browser panels, a scanning signal, and a high-contrast scoreboard make the comparison clear without relying on a generic 3D scene. Borderless URL fields use a soft, tactile focus treatment, while the floating back-to-top control fades in only after the visitor scrolls down.

<table>
  <tr>
    <td colspan="2"><img src="docs/screenshots/landing-desktop.png" alt="Site Duel redesigned desktop arena" width="100%"></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/landing-dark.png" alt="Site Duel dark theme with the back-to-top control revealed after scrolling" width="100%"></td>
    <td width="50%"><img src="docs/screenshots/landing-mobile.png" alt="Site Duel responsive mobile experience" width="100%"></td>
  </tr>
</table>

## What it does

- Audits two or three public websites concurrently using real HTTP responses, HTML, and response headers.
- Scores five areas: **Performance, SEO, Security, Mobile & Access, and Tech & Trust**.
- Integrates optional Google PageSpeed Insights mobile and desktop metrics. Missing PSI data is disclosed, never fabricated.
- Shows check-level evidence, failed checks, and actionable remediation.
- Builds a prioritized **Win Plan** ranked by impact and effort, with score-gain estimates based on the audit rules.
- Supports live job progress through Server-Sent Events, with polling fallback and persisted job state.
- Includes a public upset leaderboard, opt-in showcase duels, local rematch history, and three-site Triple Threat matches.
- Exports branded PDF reports, social share cards, and embeddable SVG result badges.
- Includes light/dark themes, responsive layouts, keyboard shortcuts, reduced-motion support, borderless URL inputs with animated focus states, and a scroll-triggered back-to-top control.

## How scoring works

Each audit rule has a defined maximum weight. Passing earns the rule's weight; failing earns zero. Category scores are calculated from earned weight divided by possible weight, and the overall score is the mean of the five categories. When usable PageSpeed Insights data is available, it is blended into the performance score.

The Win Plan estimates score gains from the exact rule weights and accounts for the PageSpeed blend. The revenue-at-risk display is an illustrative scenario, **not** a measured revenue forecast.

## Tech stack

**Frontend**
- React 19, TypeScript, Vite
- CSS-driven motion, responsive layout, and custom interface illustration
- GSAP ScrollTrigger for section reveals and pinned audit cards
- Lucide icons
- Playwright for browser-level QA

**Backend**
- Python, Django, Django REST Framework
- HTTPX for website requests and PageSpeed integration
- PostgreSQL, Pillow, ReportLab, WhiteNoise, Gunicorn

**Infrastructure**
- Cloudflare Pages — frontend
- EthioDeploy / Nixpacks — Django API
- Neon — PostgreSQL

## API

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health/` | Service health |
| POST | `/api/jobs/` | Start an audit job |
| GET | `/api/jobs/{uuid}/` | Read job status and result |
| GET | `/api/jobs/{uuid}/events/` | Stream progress via SSE |
| POST | `/api/duels/` | Synchronous duel endpoint |
| GET | `/api/duels/{slug}/` | Retrieve a saved duel |
| GET | `/api/leaderboard/` | Public opt-in leaderboard |
| GET | `/share/{slug}/` | Share page with social metadata |
| GET | `/api/duels/{slug}/report.pdf` | Download PDF report |
| GET | `/api/duels/{slug}/og.png` | 1200 × 630 social card |
| GET | `/api/duels/{slug}/badge.svg` | Embeddable SVG badge |

## Run locally

### Backend

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo
python manage.py runserver
```

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

Set `VITE_API_URL` in `frontend/.env.local` to your backend origin.

## Environment

Backend:
- `SECRET_KEY` — private Django secret; never commit it.
- `DEBUG` — set to `false` in production.
- `ALLOWED_HOSTS` — API hostname and required internal health-check hostnames.
- `DATABASE_URL` — PostgreSQL connection string with SSL.
- `CORS_ALLOWED_ORIGINS` — exact frontend origin.
- `CSRF_TRUSTED_ORIGINS` — trusted HTTPS frontend origin.
- `PSI_API_KEY` — optional Google PageSpeed Insights key.

Frontend:
- `VITE_API_URL` — backend API origin.

## Security and audit boundaries

- Only HTTP and HTTPS URLs are accepted.
- URL credentials and private, loopback, link-local, and reserved IP destinations are blocked.
- DNS results and every redirect target are revalidated to reduce SSRF risk.
- Requests have a 12-second timeout, a five-redirect limit, and a 2 MB streamed response-body cap.
- API throttling limits public requests and audit-job creation.

Site Duel is a **baseline HTTP/HTML/header audit**, not a full browser crawl or penetration test. It does not inspect every linked page or independently verify every robots.txt and sitemap endpoint.

## Verification

- Backend: Django system checks and **47 passing pytest tests** (last recorded backend QA).
- Python lint: Ruff.
- Frontend: Oxlint, TypeScript, and Vite production build.
- Browser QA: audit flows, progress events, two- and three-site results, exports, command palette, responsive layouts, and recovery behavior.
- Current redesign browser checks: 1440 × 900 desktop hero viewport, 390px mobile viewport, no horizontal overflow, theme toggle, and no browser runtime errors.

## Deployment

The backend uses the Nixpacks configuration in `backend/nixpacks.toml`. It installs dependencies with the configured Python package workflow, runs migrations and collects static files during build, then starts Gunicorn.

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for deployment settings and environment configuration.

---

Built by **VORNEX**.
