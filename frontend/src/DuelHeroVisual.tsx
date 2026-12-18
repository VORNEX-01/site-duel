import { useEffect, useState } from 'react'

const signals = ['CORE WEB VITALS','CRAWLABILITY','SECURITY POSTURE','TRUST SIGNALS']
export default function DuelHeroVisual({youScore,rivalScore,loading,progress}:{youScore:number;rivalScore:number;loading:boolean;progress:number}) {
  const [active,setActive]=useState(0)
  useEffect(()=>{const id=window.setInterval(()=>setActive(v=>(v+1)%signals.length),2100);return()=>window.clearInterval(id)},[])
  return <div className={'duel-visual '+(loading?'is-scanning':'')} aria-label="Animated head-to-head website audit visualization">
    <div className="visual-topline"><span><i className="visual-live"/> LIVE COMPETITIVE INTELLIGENCE</span><span>ARENA / 001</span></div>
    <div className="visual-grid" aria-hidden="true"/>
    <div className="visual-orbit orbit-a"/><div className="visual-orbit orbit-b"/>
    <div className="visual-beam"/>
    <div className="site-window site-window-you">
      <div className="window-chrome"><span className="window-dots"><i/><i/><i/></span><span>YOUR WEBSITE</span><b>01 / YOU</b></div>
      <div className="window-content">
        <div className="mock-nav"><b>YOUR BRAND</b><span>PRODUCT&nbsp;&nbsp; ABOUT&nbsp;&nbsp; CONTACT</span></div>
        <div className="mock-hero"><div><i>BUILT TO PERFORM</i><b>Make your<br/>next move.</b><span className="mock-cta">EXPLORE NOW ↗</span></div><div className="mock-art"><i/><b/><span/></div></div>
        <div className="mock-stats"><span><b>{youScore || '—'}</b><small>PERFORMANCE</small></span><span><b>FAST</b><small>RESPONSE</small></span><span><b>✓</b><small>VERIFIED</small></span></div>
      </div>
      <div className="window-foot"><span>YOUR ADVANTAGE</span><b>{youScore>rivalScore?'LEADING':'IN THE RACE'}</b></div>
    </div>
    <div className="site-window site-window-rival">
      <div className="window-chrome"><span className="window-dots"><i/><i/><i/></span><span>RIVAL WEBSITE</span><b>02 / RIVAL</b></div>
      <div className="window-content rival-content">
        <div className="mock-nav"><b>RIVAL CO.</b><span>WORK&nbsp;&nbsp; JOURNAL&nbsp;&nbsp; CONTACT</span></div>
        <div className="rival-hero"><div className="rival-image"><i/><b/><span/></div><div><i>THE NEXT STANDARD</i><b>Designed<br/>to compete.</b><span className="mock-cta">DISCOVER ↗</span></div></div>
        <div className="mock-stats"><span><b>{rivalScore || '—'}</b><small>PERFORMANCE</small></span><span><b>LIVE</b><small>RESPONSE</small></span><span><b>✓</b><small>VERIFIED</small></span></div>
      </div>
      <div className="window-foot"><span>THE CHALLENGER</span><b>{rivalScore>youScore?'TAKING THE LEAD':'UNDER REVIEW'}</b></div>
    </div>
    <div className="duel-core"><span>VS</span><i/><b>LIVE<br/>AUDIT</b></div>
    <div className="visual-bottom"><div className="visual-signal"><span>SCANNING SIGNAL</span><b key={active}>{signals[active]}</b></div><div className="visual-progress"><i style={{width:(loading?progress:68)+'%'}}/></div><span className="visual-index">HTTP / PSI / SEO / SECURITY</span></div>
    <div className="visual-corner corner-tl">VORNEX / SITE DUEL</div><div className="visual-corner corner-br">NO GUESSWORK. JUST EVIDENCE.</div>
  </div>
}
