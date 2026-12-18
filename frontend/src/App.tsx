import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, PointerEvent } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import './App.css'

type Finding = {
  name: string
  passed: boolean
  severity: string
  evidence: string
  explanation?: string
  fix: string
  points: number
  weight?: number
}
type AuditRound = {
  name: string
  score: number
  findings: Finding[]
  baseline_score?: number
  psi_performance?: number
  psi_evidence?: Record<string, { scores?: Record<string, number | null>; metrics?: Record<string, { value: string | null }> }>
}
type Audit = {
  url: string
  final_url?: string
  score: number
  rounds: AuditRound[]
  findings: Finding[]
  metrics?: { response_ms?: number; bytes?: number; status?: number }
  psi?: { available: boolean; data?: Record<string, { scores?: Record<string, number | null>; metrics?: Record<string, { value: string | null }> }> }
}
type DuelResult = {
  slug: string
  you: Audit
  rival: Audit
  third?: Audit | null
  winner: string
  margin: number
  methodology: string
}
type PublicDuel = {
  slug: string
  you_url: string
  rival_url: string
  you_score: number
  rival_score: number
  third_url?: string | null
  third_score?: number | null
  winner: string
  created_at: string
  you_rounds: { name: string; score: number }[]
  rival_rounds: { name: string; score: number }[]
  third_rounds?: { name: string; score: number }[]
}
type RoundSpec = { name: string; measure: string; note: string }
type PlanItem = { site: string; name: string; evidence: string; fix: string; impact: number; effort: number; weight: number }

const api = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '')
async function fetchWithRetry(url: string, init: RequestInit = {}, attempts = 3): Promise<Response> {
  let lastError: unknown
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await fetch(url, init)
      if (response.ok || response.status < 500 || attempt === attempts - 1) return response
      lastError = new Error('Temporary API error: HTTP ' + response.status)
    } catch (error) {
      lastError = error
      if (attempt === attempts - 1) throw error
    }
    await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)))
  }
  throw lastError instanceof Error ? lastError : new Error('Fetch failed after retries')
}

const roundSpecs: RoundSpec[] = [
  { name: 'Performance', measure: 'Response time, TTFB, compression, cache policy and payload size.', note: 'Speed is measured from the fetched response and PageSpeed where available.' },
  { name: 'SEO', measure: 'Title, meta description, canonical URL, H1, image alt, sitemap and structured data.', note: 'Only signals visible in the fetched page are scored.' },
  { name: 'Security', measure: 'HTTPS plus transport, framing, content, referrer and permissions headers.', note: 'A missing header is shown with its evidence and a specific fix.' },
  { name: 'Mobile & Access', measure: 'Viewport declaration and document language, plus PageSpeed accessibility signals.', note: 'Mobile performance and accessibility results stay separate from the baseline score.' },
  { name: 'Tech & Trust', measure: 'Discoverable contact, about, privacy and terms signals.', note: 'A small set of verifiable trust signals, not an arbitrary trust rating.' },
]
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const num = new Intl.NumberFormat('en-US')
const shortHost = (value: string) => {
  try { return new URL(value).hostname.replace(/^www\./, '') } catch { return value }
}
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

function CropFrame({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={'crop-frame ' + className}><span className="crop crop-tl" /><span className="crop crop-tr" /><span className="crop crop-bl" /><span className="crop crop-br" />{children}</div>
}

function Arena({ youScore, rivalScore, youName, rivalName, activeRound, pending }: {
  youScore: number; rivalScore: number; youName: string; rivalName: string; activeRound: number; pending: boolean
}) {
  const youHeight = 72 + (pending ? 0 : youScore * 2.05)
  const rivalHeight = 72 + (pending ? 0 : rivalScore * 2.05)
  const slab = (height: number, x: number, color: string, prefix: string) => {
    const slabHeight = height / 5
    return Array.from({ length: 5 }, (_, index) => {
      const y = 420 - ((index + 1) * slabHeight) - (index * 4)
      const opacity = index <= Math.floor((activeRound + 1) / 5 * 4) ? 0.2 + (index * 0.055) : 0.06
      return <g key={prefix + index} className="arena-slab">
        <rect x={x} y={y} width="112" height={slabHeight} fill={color} fillOpacity={opacity} stroke={color} strokeWidth="1.2" />
        <path d={'M ' + x + ' ' + y + ' l 12 5 h 88'} fill="none" stroke={color} strokeWidth="1.6" opacity=".9" />
      </g>
    })
  }
  const ticks = Array.from({ length: 64 }, (_, index) => {
    const angle = (Math.PI * 2 * index) / 64
    const major = index % 4 === 0
    const r1 = major ? 206 : 213
    const r2 = 222
    return <line key={index} x1={360 + Math.cos(angle) * r1} y1={238 + Math.sin(angle) * r1} x2={360 + Math.cos(angle) * r2} y2={238 + Math.sin(angle) * r2} className={major ? 'arena-tick major' : 'arena-tick'} />
  })
  return <CropFrame className="arena-shell">
    <div className="arena-meta"><span>{pending ? 'SYNCING PUBLIC SCORES' : 'LIVE SCORE MODEL'}</span><span>ROUND 0{activeRound + 1} / 05</span></div>
    <svg className="arena-svg" viewBox="0 0 720 540" role="img" aria-label={pending ? 'Website duel arena. Loading public scores.' : 'Website duel arena. ' + youName + ' score ' + youScore + ', ' + rivalName + ' score ' + rivalScore}>
      <defs>
        <pattern id="arena-grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" className="grid-line" /></pattern>
        <linearGradient id="floor-fade" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopOpacity=".04" /><stop offset="100%" stopOpacity=".24" /></linearGradient>
      </defs>
      <circle cx="360" cy="238" r="222" className="arena-ring" />
      <circle cx="360" cy="238" r="176" className="arena-ring" />
      <circle cx="360" cy="238" r="130" className="arena-ring" />
      <circle cx="360" cy="238" r="84" className="arena-ring" />
      {ticks}
      <path d="M68 350H652L566 500H154Z" fill="url(#arena-grid)" stroke="var(--line-strong)" strokeWidth="1" />
      <path d="M68 350H652L566 500H154Z" fill="url(#floor-fade)" />
      {Array.from({ length: 8 }, (_, i) => <path key={'floor-x' + i} d={'M ' + (100 + i * 74) + ' 350 L ' + (190 + i * 48) + ' 500'} className="floor-etch" />)}
      {Array.from({ length: 5 }, (_, i) => <path key={'floor-y' + i} d={'M ' + (90 + i * 16) + ' ' + (374 + i * 24) + ' H ' + (630 - i * 16)} className="floor-etch" />)}
      {slab(youHeight, 190, 'var(--ochre)', 'you')}
      {slab(rivalHeight, 418, 'var(--vermilion)', 'rival')}
      <path d="M190 420H302 M418 420H530" stroke="var(--ink)" strokeOpacity=".75" />
      <text x="246" y={Math.max(130, 420 - youHeight - 17)} textAnchor="middle" className="arena-score you-score">{pending ? '—' : youScore}</text>
      <text x="474" y={Math.max(130, 420 - rivalHeight - 17)} textAnchor="middle" className="arena-score rival-score">{pending ? '—' : rivalScore}</text>
      <text x="246" y="448" textAnchor="middle" className="arena-name">{youName.toUpperCase().slice(0, 16)}</text>
      <text x="474" y="448" textAnchor="middle" className="arena-name">{rivalName.toUpperCase().slice(0, 16)}</text>
      <text x="360" y="268" textAnchor="middle" className="arena-vs">VS</text>
      <path d="M18 18H48 M18 18V48 M672 18H702 M702 18V48 M18 492H48 M18 492V522 M672 522H702 M702 492V522" className="arena-crop" />
    </svg>
    <div className="arena-round-caption"><span>{roundSpecs[activeRound].name.toUpperCase()}</span><span className="mono">/ 05</span></div>
    <div className="arena-progress" aria-label="Round reveal progress">{roundSpecs.map((round, index) => <i key={round.name} className={index <= activeRound ? 'is-active' : ''} />)}</div>
  </CropFrame>
}

function ScoreTicker({ duels }: { duels: PublicDuel[] }) {
  if (!duels.length) return <div className="ticker-empty mono">PUBLIC DUEL LOG / WAITING FOR FIRST VERIFIED MATCH</div>
  return <div className="ticker" aria-label="Latest public duels"><div className="ticker-track">
    {[...duels.slice(0, 3), ...duels.slice(0, 3)].map((duel, index) => <span className="ticker-item" key={duel.slug + '-' + index}>
      <b>{shortHost(duel.you_url)}</b> <strong>{duel.you_score}</strong><i>VS</i><b>{shortHost(duel.rival_url)}</b> <strong className="rival-number">{duel.rival_score}</strong><em>{duel.winner}</em>
    </span>)}
  </div></div>
}

function App() {
  const root = useRef<HTMLElement>(null)
  const startButton = useRef<HTMLButtonElement>(null)
  const resultAnchor = useRef<HTMLElement>(null)
  const [you, setYou] = useState('https://github.com')
  const [rival, setRival] = useState('https://gitlab.com')
  const [third, setThird] = useState('')
  const [thirdEnabled, setThirdEnabled] = useState(false)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<DuelResult | null>(null)
  const [publicPlan, setPublicPlan] = useState<DuelResult | null>(null)
  const [error, setError] = useState('')
  const [dark, setDark] = useState(false)
  const [activeRound, setActiveRound] = useState(0)
  const [duels, setDuels] = useState<PublicDuel[]>([])
  const [archiveLoading, setArchiveLoading] = useState(true)
  const [traffic, setTraffic] = useState(12000)
  const [value, setValue] = useState(85)
  const [showEvidence, setShowEvidence] = useState(false)

  const latest = duels[0]
  const arenaPending = archiveLoading && !latest && !result
  const arenaScores = result
    ? [result.you.score, result.rival.score]
     : latest ? [latest.you_score, latest.rival_score] : [0, 0]
  const arenaNames = result
    ? [shortHost(result.you.url), shortHost(result.rival.url)]
    : latest ? [shortHost(latest.you_url), shortHost(latest.rival_url)] : ['YOU', 'RIVAL']
  const monthlyLoss = traffic * 0.01 * value
  const activeDuelName = arenaPending ? 'CONNECTING TO PUBLIC SCOREBOARD' : latest ? shortHost(latest.you_url) + ' / ' + shortHost(latest.rival_url) : 'NO PUBLIC DUEL YET'

  const planItems = useMemo<PlanItem[]>(() => {
    const source = result || publicPlan
    if (!source) return []
    const audits: [string, Audit][] = [['YOU', source.you], ['RIVAL', source.rival], ...(source.third ? [['THIRD', source.third] as [string, Audit]] : [])]
    const items = audits.flatMap(([site, audit]) => (audit.findings || [])
      .filter((finding) => !finding.passed)
      .map((finding) => {
        const weight = finding.weight || Math.max(1, finding.points)
        const effort = /content-security-policy|structured data|sitemap/i.test(finding.name) ? 4
          : /canonical|meta description|page title|viewport|lang/i.test(finding.name) ? 1
            : /cache|compression|response size/i.test(finding.name) ? 2 : 3
        return {
          site, name: finding.name, evidence: finding.evidence, fix: finding.fix,
          weight, effort, impact: clamp(Math.round(weight * 7.5 + 20), 25, 96),
        }
      }))
    return items.sort((a, b) => (b.impact / b.effort) - (a.impact / a.effort)).slice(0, 8)
  }, [result, publicPlan])

  useEffect(() => {
    const savedTheme = window.localStorage.getItem('site-duel-theme')
    if (savedTheme === 'dark') setDark(true)
    const savedResult = window.localStorage.getItem('site-duel-last-result')
    if (savedResult) {
      try { setResult(JSON.parse(savedResult) as DuelResult) } catch { window.localStorage.removeItem('site-duel-last-result') }
    }
    fetchWithRetry(api + '/api/leaderboard/', { headers: { Accept: 'application/json' } })
      .then((response) => response.ok ? response.json() as Promise<PublicDuel[]> : [])
      .then((items) => {
        const matches = Array.isArray(items) ? items : []
        setDuels(matches)
        setArchiveLoading(false)
        if (matches[0]?.slug) {
          fetch(api + '/api/duels/' + encodeURIComponent(matches[0].slug) + '/', { headers: { Accept: 'application/json' } })
            .then((response) => response.ok ? response.json() as Promise<DuelResult> : null)
            .then((match) => { if (match) setPublicPlan(match) })
            .catch(() => undefined)
        }
      })
      .catch(() => {
        setDuels([])
        setArchiveLoading(false)
      })
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    window.localStorage.setItem('site-duel-theme', dark ? 'dark' : 'light')
  }, [dark])

  useEffect(() => {
    const keyHandler = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setDark((current) => !current)
      }
    }
    window.addEventListener('keydown', keyHandler)
    return () => window.removeEventListener('keydown', keyHandler)
  }, [])

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return
    const timer = window.setInterval(() => setActiveRound((current) => (current + 1) % roundSpecs.length), 1900)
    return () => window.clearInterval(timer)
  }, [])

  useLayoutEffect(() => {
    if (!root.current) return
    gsap.registerPlugin(ScrollTrigger)
    const context = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>('.round-card')
      const canPin = window.matchMedia('(min-width: 1024px) and (prefers-reduced-motion: no-preference)').matches
      if (canPin) {
        ScrollTrigger.create({
          trigger: '.round-section',
          start: 'top top+=92',
          end: 'bottom bottom-=80',
          pin: '.round-pin',
          pinSpacing: false,
          anticipatePin: 1,
        })
      }
      cards.forEach((card, index) => {
        const fill = card.querySelector<HTMLElement>('.round-meter-fill')
        gsap.fromTo(card, { opacity: 0.68, y: 22 }, {
          opacity: 1, y: 0, duration: 0.6, ease: 'power3.out',
          scrollTrigger: { trigger: card, start: 'top 84%', end: 'top 40%', scrub: true },
        })
        if (fill) gsap.fromTo(fill, { scaleX: 0 }, {
          scaleX: 1, transformOrigin: 'left center', ease: 'none',
          scrollTrigger: { trigger: card, start: 'top 86%', end: 'top 42%', scrub: true },
        })
        ScrollTrigger.create({
          trigger: card,
          start: 'top 60%',
          onEnter: () => setActiveRound(index),
          onEnterBack: () => setActiveRound(index),
        })
      })
    }, root)
    return () => context.revert()
  }, [])

  useEffect(() => {
    if (result) resultAnchor.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
  }, [result])

  async function runDuel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const body: { you: string; rival: string; third?: string } = { you, rival }
      if (thirdEnabled && third.trim()) body.third = third.trim()
      const response = await fetch(api + '/api/duels/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(95000),
      })
      const data = await response.json() as DuelResult & { detail?: string }
      if (!response.ok) throw new Error(data.detail || 'The audit could not be completed.')
      setResult(data)
      setPublicPlan(data)
      window.localStorage.setItem('site-duel-last-result', JSON.stringify(data))
      fetchWithRetry(api + '/api/leaderboard/', { headers: { Accept: 'application/json' } })
        .then((res) => res.ok ? res.json() as Promise<PublicDuel[]> : [])
        .then((items) => setDuels(Array.isArray(items) ? items : []))
        .catch(() => undefined)
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'The audit could not be completed.'
      setError(message.includes('Timeout') ? 'The audit took too long. Retry with sites that respond consistently.' : message)
    } finally {
      setLoading(false)
    }
  }

  function toggleTheme() { setDark((current) => !current) }

  function magneticMove(event: PointerEvent<HTMLButtonElement>) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !startButton.current) return
    const rect = event.currentTarget.getBoundingClientRect()
    const dx = event.clientX - (rect.left + rect.width / 2)
    const dy = event.clientY - (rect.top + rect.height / 2)
    startButton.current.style.transform = 'translate3d(' + (dx * 0.045) + 'px,' + (dy * 0.07) + 'px,0)'
  }

  function magneticReset() {
    if (startButton.current) startButton.current.style.transform = 'translate3d(0,0,0)'
  }

  const evidenceAudits: [string, Audit][] = result
    ? [['YOU', result.you], ['RIVAL', result.rival], ...(result.third ? [['THIRD', result.third] as [string, Audit]] : [])]
    : []

  function useRematch() {
    setResult(null)
    window.localStorage.removeItem('site-duel-last-result')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return <main className="app" ref={root}>
    <header className="topbar">
      <a className="wordmark" href="#top" aria-label="Site Duel home">SITE<span>DUEL</span><i> / VORNEX</i></a>
      <nav aria-label="Main navigation">
        <a href="#rounds">Rounds</a><a href="#cost">Revenue impact</a><a href="#win-plan">Win plan</a><a href="#proof">Proof</a>
      </nav>
      <button className="theme-toggle" type="button" onClick={toggleTheme} aria-label="Toggle color theme"><span>{dark ? 'LIGHT' : 'DARK'}</span><kbd>CTRL K</kbd><i className="theme-switch" /></button>
    </header>

    <section className="hero section-shell" id="top">
      <div className="hero-copy">
        <p className="eyebrow"><span className="status-dot" />INDEPENDENT WEBSITE PERFORMANCE ARENA <b>/ 001</b></p>
        <h1>YOUR SITE.<br />THEIR SITE.<br />ONE <em>WINNER.</em></h1>
        <p className="hero-intro">A head-to-head website audit. Real response data, PageSpeed evidence and a ranked plan to close the gap.</p>
        <form className="duel-form" onSubmit={runDuel}>
          <label className="url-field"><span className="fighter-chip you-chip" /> <b>YOU</b><input aria-label="Your website URL" type="url" value={you} onChange={(event) => setYou(event.target.value)} required placeholder="https://your-site.com" /></label>
          <label className="url-field"><span className="fighter-chip rival-chip" /> <b>RIVAL</b><input aria-label="Rival website URL" type="url" value={rival} onChange={(event) => setRival(event.target.value)} required placeholder="https://their-site.com" /></label>
          {thirdEnabled && <label className="url-field third-field"><span className="fighter-chip third-chip" /><b>THIRD</b><input aria-label="Third website URL" type="url" value={third} onChange={(event) => setThird(event.target.value)} required placeholder="https://third-site.com" /><button type="button" className="remove-third" onClick={() => { setThirdEnabled(false); setThird('') }} aria-label="Remove third fighter">×</button></label>}
          <div className="form-actions">
            <button ref={startButton} className="start-button" type="submit" disabled={loading} onPointerMove={magneticMove} onPointerLeave={magneticReset}>
              <span>{loading ? 'AUDIT IN PROGRESS…' : 'START DUEL'}</span><b>↗</b>
            </button>
            <button type="button" className="third-link" onClick={() => setThirdEnabled((current) => !current)}>{thirdEnabled ? '− REMOVE THIRD FIGHTER' : '+ ADD A THIRD FIGHTER'}</button>
          </div>
          {error && <p className="error-message" role="alert">{error}</p>}
          <p className="form-note">NO SIGNUP. NO FABRICATED SCORES. BLOCKED SITES ARE FLAGGED, NOT GUESSED.</p>
        </form>
      </div>
      <div className="hero-arena">
        <div className="arena-overline"><span>01—02 / THE WEIGH-IN</span><span>LIVE / HTTP + PSI</span></div>
        <Arena youScore={arenaScores[0]} rivalScore={arenaScores[1]} youName={arenaNames[0]} rivalName={arenaNames[1]} activeRound={activeRound} pending={arenaPending} />
        <div className="arena-caption"><span>FEATURED PUBLIC DUEL</span><b>{activeDuelName}</b></div>
      </div>
      <div className="hero-footer"><span>THE PUBLIC SCOREBOARD</span><span>RECENT MATCHES <b>↘</b></span></div>
      <ScoreTicker duels={duels} />
    </section>

    {result && <section className="results-section section-shell" ref={resultAnchor} id="result">
      <div className="section-kicker"><span>LIVE AUDIT / {result.slug.toUpperCase()}</span><span className="status-pill"><i /> VERIFIED RESPONSE</span></div>
      <div className="results-heading"><p className="eyebrow">DUEL COMPLETE / NORMALIZED SCORES</p><h2>{result.winner === 'DRAW' ? 'DEAD HEAT.' : result.winner + ' WINS.'}</h2><p className="results-subtitle">{result.margin} point margin across five measured rounds.</p></div>
      <div className={'scoreboard ' + (result.third ? 'has-third' : '')}>
        <ScoreTile label="YOU" audit={result.you} tone="you" />
        <span className="score-vs">VS</span>
        <ScoreTile label="RIVAL" audit={result.rival} tone="rival" />
        {result.third && <><span className="score-vs third-vs">VS</span><ScoreTile label="THIRD" audit={result.third} tone="third" /></>}
      </div>
      <div className="results-table-wrap"><table className="results-table"><thead><tr><th>ROUND</th><th>YOU</th><th>RIVAL</th>{result.third && <th>THIRD</th>}<th>EDGE</th></tr></thead><tbody>{roundSpecs.map((round, index) => {
        const a = result.you.rounds[index]?.score ?? 0
        const b = result.rival.rounds[index]?.score ?? 0
        const c = result.third?.rounds[index]?.score ?? 0
        const top = Math.max(a, b, result.third ? c : 0)
        const winner = [a, b, ...(result.third ? [c] : [])].filter((score) => score === top).length > 1 ? 'DRAW' : top === a ? 'YOU' : top === b ? 'RIVAL' : 'THIRD'
        return <tr key={round.name}><td>{round.name}</td><td className="mono">{a}</td><td className="mono">{b}</td>{result.third && <td className="mono">{c}</td>}<td className="mono">{winner}</td></tr>
      })}</tbody></table></div>
      <div className="evidence-toggle-row"><button className="text-button" type="button" onClick={() => setShowEvidence((current) => !current)}>{showEvidence ? '− HIDE EVIDENCE' : '+ OPEN EVIDENCE DRAWER'} <span>({result.you.findings.length + result.rival.findings.length + (result.third?.findings.length || 0)} CHECKS)</span></button><button className="text-button" type="button" onClick={useRematch}>↗ RUN A REMATCH</button></div>
      {showEvidence && <div className="evidence-drawer">
        {evidenceAudits.map(([site, audit]) => <div className="evidence-column" key={site}>
          <h3>{site} / {shortHost(audit.url)}</h3>
          {audit.findings.map((finding) => <article className="evidence-item" key={site + finding.name}><span className={finding.passed ? 'evidence-status passed' : 'evidence-status failed'}>{finding.passed ? 'PASS' : 'FIX'}</span><div><b>{finding.name}</b><p>{finding.evidence}</p><small>{finding.fix}</small></div></article>)}
        </div>)}
      </div>}
      <p className="method-note">{result.methodology}</p>
    </section>}

    <section className="round-section section-shell" id="rounds">
      <div className="section-intro">
        <p className="eyebrow">01 / THE ROUNDS</p>
        <h2>FIVE WAYS<br />TO LOSE<br /><em>YOUR EDGE.</em></h2>
        <p>Every round has a defined scope. Every score has an observable signal behind it.</p>
        <div className="rounds-footnote"><span>FEATURED MATCH</span><b>{latest ? shortHost(latest.you_url) + ' / ' + shortHost(latest.rival_url) : 'WAITING FOR A PUBLIC MATCH'}</b></div>
      </div>
      <div className="rounds-main">
        <CropFrame className="round-pin">
          <span className="round-pin-kicker">ROUND 0{activeRound + 1} / LIVE FOCUS</span>
          <strong>{roundSpecs[activeRound].name}</strong>
          <p>{roundSpecs[activeRound].note}</p>
          <div className="round-pin-score">
            <span>YOU <b className="mono">{latest?.you_rounds?.[activeRound]?.score ?? '—'}</b></span>
            <span>RIVAL <b className="mono">{latest?.rival_rounds?.[activeRound]?.score ?? '—'}</b></span>
          </div>
          <div className="round-pin-dots">{roundSpecs.map((round, index) => <i key={round.name} className={index === activeRound ? 'active' : ''} />)}</div>
        </CropFrame>
        <div className="round-card-list">
          {roundSpecs.map((round, index) => {
            const youScore = latest?.you_rounds?.[index]?.score
            const rivalScore = latest?.rival_rounds?.[index]?.score
            return <CropFrame className="round-card" key={round.name}>
              <div className="round-card-top"><span>ROUND 0{index + 1}</span><span className="mono">MEASURED / 02 SITES</span></div>
              <h3>{round.name}</h3><p>{round.measure}</p>
              <div className="round-card-score">
                <span>YOU <b className="mono">{youScore ?? '—'}</b></span>
                <span>RIVAL <b className="mono">{rivalScore ?? '—'}</b></span>
              </div>
              <div className="round-meter"><i className="round-meter-you"><b className="round-meter-fill" style={{ width: (youScore ?? 0) + '%' }} /></i><i className="round-meter-rival"><b className="round-meter-fill" style={{ width: (rivalScore ?? 0) + '%' }} /></i></div>
              <span className="round-card-mark">↗</span>
            </CropFrame>
          })}
        </div>
      </div>
    </section>

    <section className="cost-section section-shell" id="cost">
      <div className="section-intro cost-intro">
        <p className="eyebrow">02 / WHAT IT COSTS</p>
        <h2>THE GAP<br />HAS A <em>PRICE.</em></h2>
        <p>Model the monthly revenue exposed by a one percentage-point conversion gap. Change the inputs; the estimate updates live.</p>
        <p className="assumption-note">ILLUSTRATIVE SCENARIO / NOT A MEASURED REVENUE FORECAST</p>
      </div>
      <CropFrame className="revenue-meter">
        <div className="meter-top"><span>REVENUE-LOSS METER</span><span className="status-pill">LIVE MODEL</span></div>
        <div className="meter-output"><span>EST. MONTHLY REVENUE AT RISK</span><strong className="mono">{currency.format(monthlyLoss)}</strong><small>1.0 percentage-point conversion gap</small></div>
        <div className="slider-control"><label htmlFor="traffic-range"><span>MONTHLY VISITORS</span><b className="mono">{num.format(traffic)}</b></label><input id="traffic-range" type="range" min="1000" max="100000" step="1000" value={traffic} style={{ '--range-progress': (((traffic - 1000) / 99000) * 100) + '%' } as React.CSSProperties} onChange={(event) => setTraffic(Number(event.target.value))} /><div className="range-labels"><span>1K</span><span>100K</span></div></div>
        <div className="slider-control"><label htmlFor="value-range"><span>VALUE PER CONVERSION</span><b className="mono">{currency.format(value)}</b></label><input id="value-range" type="range" min="5" max="500" step="5" value={value} style={{ '--range-progress': (((value - 5) / 495) * 100) + '%' } as React.CSSProperties} onChange={(event) => setValue(Number(event.target.value))} /><div className="range-labels"><span>$5</span><span>$500</span></div></div>
        <div className="meter-equation mono"><span>{num.format(traffic)} VISITS</span><i>×</i><span>1% GAP</span><i>×</i><span>{currency.format(value)} VALUE</span></div>
      </CropFrame>
    </section>

    <section className="win-section section-shell" id="win-plan">
      <div className="section-intro">
        <p className="eyebrow">03 / WIN PLAN</p>
        <h2>FIX WHAT<br />MOVES THE <em>NEEDLE.</em></h2>
        <p>Failed checks become actions. Impact is weighted by the audit rule; effort is a transparent implementation estimate.</p>
      </div>
      <div className="win-main">
        <CropFrame className="impact-plot">
          <div className="plot-head"><span>IMPACT × EFFORT</span><span>PRIORITY MAP / LIVE FINDINGS</span></div>
          <svg viewBox="0 0 640 360" role="img" aria-label="Impact and effort scatter plot for audit fixes">
            <path d="M68 26V300H610" className="plot-axis" />
            {Array.from({ length: 4 }, (_, i) => <g key={i}><path d={'M68 ' + (70 + i * 65) + 'H610'} className="plot-grid" /><path d={'M' + (176 + i * 108) + ' 26V300'} className="plot-grid" /></g>)}
            <path d="M68 300 L340 26 M340 300 L610 26" className="plot-zone" />
            {planItems.map((item, index) => {
              const x = 80 + item.effort * 100
              const y = 286 - item.impact * 2.45
              return <g key={item.site + item.name}>
                <circle cx={x} cy={y} r={7 + item.weight / 3} className={item.site === 'RIVAL' ? 'plot-point rival-point' : item.site === 'THIRD' ? 'plot-point third-point' : 'plot-point'} />
                <text x={x + 12} y={y - 9 - (index % 2) * 12} className="plot-label">{item.name.slice(0, 18)}</text>
              </g>
            })}
            <text x="68" y="331" className="plot-caption">LOW EFFORT</text><text x="610" y="331" textAnchor="end" className="plot-caption">HIGH EFFORT</text><text x="68" y="16" className="plot-caption">HIGH IMPACT ↑</text>
          </svg>
          <div className="plot-legend"><span><i className="you-dot" /> YOU</span><span><i className="rival-dot" /> RIVAL</span><span><i className="third-dot" /> THIRD</span></div>
        </CropFrame>
        <div className="win-plan-list">
          <div className="win-plan-header"><span>RANKED ACTIONS</span><span className="mono">{planItems.length.toString().padStart(2, '0')} OPEN</span></div>
          {planItems.length ? planItems.map((item, index) => <article className="plan-row" key={item.site + item.name}>
            <span className="plan-rank mono">{(index + 1).toString().padStart(2, '0')}</span><div><b>{item.name}</b><p>{item.site} / {item.evidence}</p><small>{item.fix}</small></div><span className="plan-impact mono">{item.impact}</span>
          </article>) : <div className="empty-plan"><b>NO LIVE FIX LIST YET.</b><p>Run a duel to populate this plot with failed checks and prioritized fixes from the actual response.</p><a href="#top">START A DUEL ↗</a></div>}
        </div>
      </div>
    </section>

    <section className="proof-section section-shell" id="proof">
      <div className="proof-heading">
        <div><p className="eyebrow">04 / PUBLIC PROOF</p><h2>THE SCOREBOARD<br /><em>STAYS OPEN.</em></h2></div>
        <p>Recent public match records from the live API. Scores use normalized checks and PageSpeed performance where available.</p>
      </div>
      {duels.length >= 3 ? <div className="showcase-grid">
        {duels.slice(0, 3).map((duel, index) => <CropFrame className="showcase-card" key={duel.slug}>
          <div className="showcase-top"><span>PUBLIC DUEL / 0{index + 1}</span><span className="mono">{new Date(duel.created_at).toLocaleDateString('en-US', { month: 'short', day: '2-digit' })}</span></div>
          <div className="showcase-competitors"><div><small>YOU</small><b>{shortHost(duel.you_url)}</b><strong className="mono you-number">{duel.you_score}</strong></div><i>VS</i><div><small>RIVAL</small><b>{shortHost(duel.rival_url)}</b><strong className="mono rival-number">{duel.rival_score}</strong></div></div>
          {duel.third_url && <p className="showcase-third">THIRD / {shortHost(duel.third_url)} / {duel.third_score}</p>}
          <div className="showcase-footer"><span>RESULT</span><b>{duel.winner}</b><span className="mono">#{duel.slug.slice(0, 6).toUpperCase()}</span></div>
        </CropFrame>)}
      </div> : <div className="showcase-empty"><p>THE PUBLIC ARCHIVE IS OPEN.</p><b>{duels.length} / 03 VERIFIED DUELS</b><span>Run more public matches to complete the showcase set.</span></div>}
      <div className="method-strip">
        <p className="eyebrow">05 / METHOD</p><div><b>01 / FETCH</b><span>HTTP response, redirects, headers and payload size.</span></div><div><b>02 / VERIFY</b><span>PageSpeed mobile and desktop data when Google returns it.</span></div><div><b>03 / EXPLAIN</b><span>Normalized check weights, visible evidence and concrete fixes.</span></div><a href="https://github.com/VORNEX-01/site-duel" target="_blank" rel="noreferrer">SOURCE & METHOD ↗</a>
      </div>
    </section>

    <footer className="footer section-shell">
      <a className="wordmark" href="#top">SITE<span>DUEL</span><i> / VORNEX</i></a>
      <p>Measured signals. Honest limits. A clearer next move.</p>
      <a href="https://github.com/VORNEX-01/site-duel" target="_blank" rel="noreferrer">GITHUB REPOSITORY ↗</a>
      <span className="mono">© VORNEX / 2026</span>
    </footer>
  </main>
}

function ScoreTile({ label, audit, tone }: { label: string; audit: Audit; tone: 'you' | 'rival' | 'third' }) {
  const mobile = audit.psi?.data?.mobile?.scores?.performance
  const desktop = audit.psi?.data?.desktop?.scores?.performance
  return <CropFrame className={'score-tile ' + tone}>
    <span className="score-tile-label">{label}</span>
    <strong className="mono">{audit.score}</strong>
    <b className="score-host">{shortHost(audit.url)}</b>
    <div className="score-psi"><span>MOBILE PSI <b className="mono">{mobile ?? '—'}</b></span><span>DESKTOP PSI <b className="mono">{desktop ?? '—'}</b></span></div>
  </CropFrame>
}

export default App
