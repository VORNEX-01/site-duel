import type { ReactNode } from 'react'
import type { Audit, PublicDuel } from './types'
import { shortHost } from './lib'

export function CropFrame({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={'crop-frame ' + className}><span className="crop crop-tl" /><span className="crop crop-tr" /><span className="crop crop-bl" /><span className="crop crop-br" />{children}</div>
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
