# Site Duel — Design System

## Product
A competitive audit arena for real website-vs-website comparisons. The interface should feel like a precision sports broadcast crossed with a modern product benchmark: confident, legible, evidence-first.

## Visual identity
- Light palette: cool bone #F2F4F1, white surface, deep navy ink #101C2B, restrained slate text.
- Dark palette: midnight navy #0B1421, elevated navy surfaces, soft white text.
- YOU: acid lime #C8F169. RIVAL: warm coral #FF705D. Supporting signal: teal-green.
- Display: Barlow Condensed, bold uppercase, tight tracking. UI: Geist. Numbers, URLs, scores and metrics: JetBrains Mono with tabular figures.
- Shape language: confident rounded corners for primary surfaces, thin technical borders, clear spacing, high-contrast controls.
- Icons: Lucide outline icons, consistent 2px stroke.

## Layout
- Desktop max-width 1440px with a full-viewport hero beneath the top bar.
- Hero composition: editorial duel form on the left; two animated website preview panels facing each other on a dark competitive stage on the right.
- The hero visual uses CSS motion, interface mockups, scanning beams and a central VS marker — no generic 3D pillars.
- Supporting sections: five audit rounds, revenue impact model, impact/effort plan, public proof, methodology and footer.
- Responsive breakpoints: mobile 560px, tablet 900px, desktop 901px+. Mobile stacks the form and visual vertically.
- A fixed back-to-top control remains available on long pages.

## Components
TopBar, ThemeToggle, Hero, DuelForm, DuelHeroVisual, ScoreTicker, RoundSection, RevenueImpactMeter, ImpactEffortPlot, ShowcaseCard, FullScreenWeighIn, LiveAuditLog, Scoreboard, Scorecard, EvidenceDrawer, WinPlanTable, RematchHistory, TripleThreatPodium, CommandPalette, StatusPill, CropMarks, ErrorState, EmptyState, Footer, BackToTop.

## Motion and accessibility
- Motion communicates comparison and live scanning, not decoration alone.
- Hero browser panels float independently; the scan beam and VS marker reinforce the head-to-head relationship.
- Reduced-motion preferences disable continuous animation.
- Clear focus states, semantic controls, keyboard navigation and readable text sizes.
- Full-screen weigh-in remains available during a live audit; progress is based on actual completed checks.

## Visual direction
Use midnight navy, bone white, acid lime and coral. Keep the arena cinematic but restrained. Avoid generic 3D podiums, gamer neon, purple gradients, glassmorphism, excessive microcopy, tiny controls and decorative motion that competes with the audit.
