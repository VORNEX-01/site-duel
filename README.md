# Site Duel

Site Duel is a competitive website-audit instrument. Put two sites — or three — head to head across five measurable rounds, inspect the evidence, and leave with a ranked fix plan.

**Live demo:** https://site-duel.pages.dev

## What it does

- Runs concurrent HTTP and HTML audits for two or three public website URLs.
- Scores five rounds: Performance, SEO, Security, Mobile & Access, and Tech & Trust.
- Uses Google PageSpeed Insights for mobile and desktop performance evidence when the API key is configured and Google returns data.
- Normalizes every category by its rule weights, then calculates the overall score from the five category scores. A missing check is never silently treated as a pass.
- Shows the evidence and remediation for each failed check.
- Renders the live duel as a five-slab SVG arena with an animated round reveal.
- Includes a revenue-impact scenario meter, a live findings-priority plot, a public duel ticker, and a three-match archive.
- Supports a third fighter without changing the two-fighter API contract.

## Screenshots

### Desktop — 1440px

![Site Duel desktop layout](docs/screenshots/landing-1440.png)

### Tablet — 768px

![Site Duel tablet layout](docs/screenshots/landing-768.png)

### Mobile — 375px

![Site Duel mobile layout](docs/screenshots/landing-375.png)

### Dark theme

![Site Duel dark theme](docs/screenshots/landing-1440-dark.png)

### Live duel result

![Site Duel live two-site result and normalized scorecard](docs/screenshots/live-duel-result.png)

### Duel sequence

![Site Duel animation: landing, audit and result](docs/screenshots/duel.gif)

## Stack

**Frontend:** React, TypeScript, Vite, GSAP ScrollTrigger, custom SVG arena, CSS.

**Backend:** Django, Django REST Framework, Python, PostgreSQL, HTTPX.

**Measurements:** Google PageSpeed Insights API (mobile and desktop) when configured.

**Deployment:** Cloudflare Pages for the frontend; EthioDeploy for the Django API.

## Local development

### Backend

```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

Set `VITE_API_URL` to the backend origin for the frontend environment.

## Backend environment

Required in the deployment environment:

- `SECRET_KEY`
- `DATABASE_URL`
- `ALLOWED_HOSTS`
- `CORS_ALLOWED_ORIGINS`
- `CSRF_TRUSTED_ORIGINS`

Optional:

- `PSI_API_KEY` — enables Google PageSpeed Insights mobile and desktop measurements. Without it, those metrics are explicitly marked unavailable.

Do not commit secret values.

## API

- `GET /health/` — service health.
- `POST /api/duels/` — create a duel. JSON body: `{"you":"https://site-a.com","rival":"https://site-b.com"}`. Add `"third":"https://site-c.com"` to run a three-fighter match.
- `GET /api/duels/{slug}/` — retrieve a saved duel and its evidence.
- `GET /api/leaderboard/` — latest public duel summaries and round scores.
- Public read endpoints are limited to 300 requests per hour per client IP; expensive duel creation has a separate 20-per-hour limit.

## Scoring notes

Each finding has a maximum rule weight. A passed finding earns that weight; a failed finding earns zero. A round score is the earned weight divided by the possible weight for that round. When PageSpeed performance data is available, the Performance round combines the baseline response checks and the mobile/desktop PSI performance average. The overall score is the mean of the five round scores.

The revenue meter is an illustrative scenario based on a one-percentage-point conversion gap; it is not a measured revenue forecast. The Win Plan effort axis is an implementation estimate, while its impact ranking is tied to the audit rule weights.

## Verification

- Backend: Django system check and 12 pytest tests.
- Frontend: `npm run build`.
- Browser QA: Playwright screenshots at 375px, 768px, and 1440px.
- Contrast QA: WCAG AA text contrast checked in light and dark themes, including visible input placeholders.
- Interaction QA: revenue slider and third-fighter toggle.
- Live end-to-end QA: a real two-site POST audit returns HTTP 200, renders both score tiles and all five round rows, and verifies the overall-score calculation.
- Three-fighter API smoke test: two main competitors plus a third public website, including winner and margin calculation.

The detailed browser QA results are saved in `docs/screenshots/visual-qa.json`; the live duel run is recorded in `docs/screenshots/live-duel-qa.json`. Repeat the live end-to-end test with `node frontend/scripts/functional-live.mjs`.
