# Site Duel — Design System

## Product
A precision sporting instrument for real website-vs-website audits. Transparent evidence, round scoring, and a practical rematch plan.

## Tokens
- Light background: #ECE8DF; surface: #F5F2EB; ink: #121212; muted: #5E5B52; hairline: ink at 14%.
- Dark background: #121212; surface: #1A1A19; text: #ECE8DF; hairline: bone at 14%.
- YOU: champion ochre #C99A2E. RIVAL: vermilion #E5482D. PASS: slate-green #1F3A33. Mist: #BDB8AB.
- Display: Barlow Condensed 700 uppercase, tight tracking. UI: Geist. All numbers, URLs, scores and metrics: JetBrains Mono with tabular figures.
- Scale: 12, 14, 16, 20, 28, 44, 72, 120px. Spacing: 8px grid. Radius: 2px; 999px only for status pills. No shadows.
- Signature: 1px hairlines and small L-shaped crop marks. Icons: custom SVG, 1.5px stroke, 24px grid, square caps.

## Layout
- 12-column grid, max-width 1280px, 24px gutters; generous whitespace; left aligned and asymmetric.
- Hero 100vh: editorial left content, 3D/2D arena right 60%. Sections numbered in uppercase mono.
- Top bar wordmark/nav/theme/Ctrl+K; scoreboard, audit weigh-in, scorecard, evidence drawer, revenue meter, ranked Win Plan, rematch, action bar.
- Responsive breakpoints: 375 mobile, 768 tablet, 1440 desktop. Mobile and reduced motion use intentional SVG arena.

## Components
TopBar, Hero, DuelForm, Arena3D, Arena2D, ScoreTicker, RoundSection, RevenueImpactMeter, ImpactEffortPlot, ShowcaseCard, WeighIn, LiveAuditLog, Scoreboard, Scorecard, EvidenceDrawer, PageTabs, LossGauge, WinPlanTable, RematchHistory, ActionBar, TripleThreatPodium, ThemeToggle, CommandPalette, StatusPill, CropMarks, Skeleton, ErrorState, EmptyState, Footer.

## Motion and accessibility
Single easing cubic-bezier(0.22,1,0.36,1); micro 150ms, UI 300ms, reveals 600ms, hero max 1200ms; stagger 60ms. Transform/opacity only. Reduced motion means instant changes. 2px focus rings, keyboard-first, WCAG AA, no confetti.

## Visual prohibitions
No cartoon ring, gamer neon, purple/blue gradients, glass, bento, emojis, Lottie, blobs, stock art, centered-everything or generic AI startup aesthetic.
