import type { ReactNode } from 'react'
import type { Audit, PublicDuel } from './types'
import { roundSpecs, shortHost } from './lib'

export function CropFrame({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={'crop-frame ' + className}><span className="crop crop-tl" /><span className="crop crop-tr" /><span className="crop crop-bl" /><span className="crop crop-br" />{children}</div>
}

export function Arena({ youScore, rivalScore, youName, rivalName, activeRound, pending, pulse = 0 }: {
  youScore: number; rivalScore: number; youName: string; rivalName: string; activeRound: number; pending: boolean; pulse?: number
}) {
  const youHeight = 72 + (pending ? 0 : youScore * 2.05)
  const rivalHeight = 72 + (pending ? 0 : rivalScore * 2.05)
  const slab = (height: number, x: number, color: string, prefix: string) => {
    const slabHeight = height / 5
    return Array.from({ length: 5 }, (_, index) => {
      const y = 420 - ((index + 1) * slabHeight) - (index * 4)
      const opacity = index <= Math.floor((activeRound + 1) / 5 * 4) ? 0.2 + (index * 0.055) : 0.06
      return <g key={prefix + index + "-" + pulse} className={"arena-slab " + (pulse > 0 ? "is-check-finished" : "")}>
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

export function ScoreTicker({ duels }: { duels: PublicDuel[] }) {
  if (!duels.length) return <div className="ticker-empty mono">PUBLIC DUEL LOG / WAITING FOR FIRST VERIFIED MATCH</div>
  return <div className="ticker" aria-label="Latest public duels"><div className="ticker-track">
    {[...duels.slice(0, 3), ...duels.slice(0, 3)].map((duel, index) => <span className="ticker-item" key={duel.slug + '-' + index}>
      <b>{shortHost(duel.you_url)}</b> <strong>{duel.you_score}</strong><i>VS</i><b>{shortHost(duel.rival_url)}</b> <strong className="rival-number">{duel.rival_score}</strong><em>{duel.winner}</em>
    </span>)}
  </div></div>
}


export function ScoreTile({ label, audit, tone }: { label: string; audit: Audit; tone: 'you' | 'rival' | 'third' }) {
  const mobile = audit.psi?.data?.mobile?.scores?.performance
  const desktop = audit.psi?.data?.desktop?.scores?.performance
  return <CropFrame className={'score-tile ' + tone}>
    <span className="score-tile-label">{label}</span>
    <strong className="mono">{audit.score}</strong>
    <b className="score-host">{shortHost(audit.url)}</b>
    <div className="score-psi"><span>MOBILE PSI <b className="mono">{mobile ?? '—'}</b></span><span>DESKTOP PSI <b className="mono">{desktop ?? '—'}</b></span></div>
  </CropFrame>
}
