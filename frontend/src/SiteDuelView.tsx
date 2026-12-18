import { Moon, Sun, ArrowUp } from 'lucide-react'
import { useEffect, useState, type CSSProperties } from 'react'
import type { useSiteDuel } from './hooks/useSiteDuel'
import type { Audit } from './types'
import { CropFrame, ScoreTicker, ScoreTile } from './components'
import DuelHeroVisual from './DuelHeroVisual'
import { api, roundSpecs, currency, num, shortHost } from './lib'
type SiteDuelModel = ReturnType<typeof useSiteDuel>

export default function SiteDuelView({ model }: { model: SiteDuelModel }) {
  const [showBackToTop, setShowBackToTop] = useState(false)
  const [headerFixed, setHeaderFixed] = useState(false)
  useEffect(() => {
    const updateVisibility = () => {
      setShowBackToTop(window.scrollY > 420)
      setHeaderFixed(window.scrollY > 48)
    }
    window.addEventListener('scroll', updateVisibility, { passive: true })
    updateVisibility()
    return () => window.removeEventListener('scroll', updateVisibility)
  }, [])
  const { root, startButton, resultAnchor, you, setYou, rival, setRival, third, setThird, thirdEnabled, setThirdEnabled, loading, result,  error, dark, activeRound, duels,  traffic, setTraffic, value, setValue, showEvidence, setShowEvidence, publicOptIn, setPublicOptIn, jobProgress, jobComplete, jobTotalChecks, completedChecks, duelProgress, currentCheck, latest, arenaScores, planItems, monthlyLoss, runDuel, toggleTheme, magneticMove, magneticReset, evidenceAudits, useRematch, paletteOpen, setPaletteOpen, history } = model
  return <main className="app" ref={root}>
    <header className={"topbar " + (headerFixed ? "is-scrolled" : "")}>
      <a className="wordmark" href="#top" aria-label="Site Duel home">SITE<span>DUEL</span><i> / VORNEX</i></a>
      <nav aria-label="Main navigation">
        <a href="#rounds">Rounds</a><a href="#cost">Revenue impact</a><a href="#win-plan">Win plan</a><a href="#proof">Proof</a>
      </nav>
      <button className="theme-toggle" type="button" onClick={toggleTheme} aria-label={dark ? "Switch to light theme" : "Switch to dark theme"} title={dark ? "Light theme" : "Dark theme"}><span className="theme-icon">{dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}</span><span>{dark ? "LIGHT MODE" : "DARK MODE"}</span></button>
    </header>

    {paletteOpen && <div className="command-palette-backdrop" onClick={() => setPaletteOpen(false)}><section className="command-palette" role="dialog" aria-modal="true" aria-label="Site Duel command palette" onClick={(event) => event.stopPropagation()}><p className="eyebrow">SITE DUEL / COMMANDS</p><button onClick={() => {setPaletteOpen(false);document.getElementById('top')?.scrollIntoView()}}>Start a duel <kbd>/</kbd></button><button onClick={() => {setPaletteOpen(false);document.getElementById('rounds')?.scrollIntoView()}}>Audit rounds <kbd>Alt+1</kbd></button><button onClick={() => {setPaletteOpen(false);document.getElementById('cost')?.scrollIntoView()}}>Revenue impact <kbd>Alt+2</kbd></button><button onClick={() => {setPaletteOpen(false);document.getElementById('win-plan')?.scrollIntoView()}}>Win Plan <kbd>Alt+3</kbd></button><button onClick={() => {setPaletteOpen(false);document.getElementById('proof')?.scrollIntoView()}}>Public scoreboard <kbd>Alt+4</kbd></button><button onClick={() => {setPaletteOpen(false);toggleTheme()}}>Toggle theme</button><button className="palette-close" onClick={() => setPaletteOpen(false)}>CLOSE / ESC</button></section></div>}

    {loading && <div className={'weighin-overlay '+(jobComplete?'is-complete':'')} role="status" aria-live="polite">
      <div className="weighin-top"><b>SITE DUEL / LIVE WEIGH-IN</b><span className="mono">{completedChecks.toString().padStart(3,'0')} / {jobTotalChecks} REAL CHECKS COMPLETE</span></div>
      <div className="weighin-sides">
        {(['YOU','RIVAL'] as const).map((side) => <section className={'weighin-side '+side.toLowerCase()} key={side}>
          <h2>{side}</h2><code>{side === 'YOU' ? you : rival}</code>
          <div className="weighin-bars">{roundSpecs.map((round) => {
            const done = jobProgress.filter((item) => item.site === side && item.round === round.name).length
            const total = ({'Performance':5,'SEO':8,'Security':7,'Mobile & Access':2,'Tech & Trust':1} as Record<string,number>)[round.name] || 1
            return <div className="weighin-round" key={round.name}><label>{round.name}<span>{done}/{total}</span></label><i><b style={{width:Math.min(100,done/total*100)+'%'}} /></i><small className="weighin-slab" style={{height:Math.max(2,done/total*22)+'px'}} /></div>
          })}</div>
        </section>)}
      </div>
      <div className="weighin-log mono">{jobProgress.filter((item)=>item.status==='complete').slice(-5).map((item,index)=><p key={item.site+item.check+index}><b>{item.site}</b> / {item.round} / {item.check} <span>{item.passed?'PASS':'FLAG'}</span> <small>{item.evidence}</small></p>)}<p className="weighin-current">AUDIT RUNNING — WAITING FOR REAL CHECK RESULTS…</p></div>
      <div className="weighin-sweep" />
    </div>}

    <section className={'hero section-shell '+(loading?'is-duel-running':'')} id="top">
      <div className="hero-copy">
        <p className="eyebrow"><span className="status-dot" />INDEPENDENT WEBSITE PERFORMANCE ARENA <b>/ 001</b></p>
        <h1>YOUR SITE.<br />THEIR SITE.<br />ONE <em>WINNER.</em></h1>
        <p className="hero-intro">A head-to-head website audit. Real response data, PageSpeed evidence and a ranked plan to close the gap.</p>
        <form className="duel-form" onSubmit={runDuel}>
          <label className="url-field"><span className="fighter-chip you-chip" /> <b>YOU</b><input aria-label="Your website URL" type="url" value={you} onChange={(event) => setYou(event.target.value)} required placeholder="https://your-site.com" /></label>
          <label className="url-field"><span className="fighter-chip rival-chip" /> <b>RIVAL</b><input aria-label="Rival website URL" type="url" value={rival} onChange={(event) => setRival(event.target.value)} required placeholder="https://their-site.com" /></label>
          {thirdEnabled && <label className="url-field third-field"><span className="fighter-chip third-chip" /><b>THIRD</b><input aria-label="Third website URL" type="url" value={third} onChange={(event) => setThird(event.target.value)} required placeholder="https://third-site.com" /><button type="button" className="remove-third" onClick={() => { setThirdEnabled(false); setThird('') }} aria-label="Remove third fighter">×</button></label>}
          <div className="form-actions">
            <button ref={startButton} className={'start-button '+(loading?'is-loading':'')} type="submit" disabled={loading} aria-busy={loading} onPointerMove={magneticMove} onPointerLeave={magneticReset}>
              {loading && <i className="start-progress-fill" style={{width:duelProgress+'%'}} aria-hidden="true" />}
              <span className="start-button-label">{loading ? 'AUDIT / '+duelProgress+'%' : 'START DUEL'}</span><b>{loading ? completedChecks.toString().padStart(2,'0')+'/'+jobTotalChecks : '↗'}</b>
            </button>
            {loading && <div className="duel-status-line mono" role="status" aria-live="polite"><span>{currentCheck}</span><span>{completedChecks}/{jobTotalChecks} CHECKS</span></div>}
            <button type="button" className="third-link" onClick={() => setThirdEnabled((current) => !current)}>{thirdEnabled ? '− REMOVE THIRD FIGHTER' : '+ ADD A THIRD FIGHTER'}</button>
          </div>
          {error && <p className="error-message" role="alert">{error}</p>}
          <label className="public-opt-in"><input type="checkbox" checked={publicOptIn} onChange={(event) => setPublicOptIn(event.target.checked)} /><span>OPT IN TO PUBLIC UPSET LEADERBOARD</span></label>
          <p className="form-note">NO SIGNUP. NO FABRICATED SCORES. BLOCKED SITES ARE FLAGGED, NOT GUESSED.</p>
        </form>
      </div>
      <div className={"hero-arena "+(loading?"is-duel-running":"")}>
        <DuelHeroVisual youScore={arenaScores[0]} rivalScore={arenaScores[1]} loading={loading} progress={duelProgress} />
      </div>
      <div className="hero-footer"><span>THE PUBLIC SCOREBOARD</span><span>RECENT MATCHES <b>↘</b></span></div>
      <ScoreTicker duels={duels} />
    </section>

    {result && <section className="results-section section-shell" ref={resultAnchor} id="result">
      <div className="section-kicker"><span>LIVE AUDIT / {result.slug.toUpperCase()}</span><span className="status-pill"><i /> VERIFIED RESPONSE</span></div>
      <div className="result-tools"><a href={api + '/share/' + result.slug + '/'} target="_blank" rel="noreferrer">SHARE RESULT / OG CARD ↗</a><a href={api + '/api/duels/' + result.slug + '/report.pdf'}>EXPORT BRANDED PDF ↓</a><a href={api + '/api/duels/' + result.slug + '/badge.svg'} target="_blank" rel="noreferrer">EMBED SVG BADGE ↗</a></div>
      {history.length > 1 && <div className="rematch-history"><p className="eyebrow">REMATCH HISTORY / LAST FIVE</p>{history.slice(1).map((entry)=><article key={entry.slug}><span className="mono">#{entry.slug.slice(0,6).toUpperCase()} / {entry.winner}</span><b>{entry.youScore} : {entry.rivalScore}</b><svg viewBox="0 0 100 24" aria-label="Five-round score sparkline"><polyline points={entry.youRounds.map((score,index)=>(index*24+2)+','+(22-score*.2)).join(' ')} /><polyline className="spark-rival" points={entry.rivalRounds.map((score,index)=>(index*24+2)+','+(22-score*.2)).join(' ')} /></svg></article>)}</div>}
      <div className="results-heading"><p className="eyebrow">DUEL COMPLETE / NORMALIZED SCORES</p><h2>{result.winner === 'DRAW' ? 'DEAD HEAT.' : result.winner + ' WINS.'}</h2><p className="results-subtitle">{result.margin} point margin across five measured rounds.</p></div>
      <div className={'scoreboard ' + (result.third ? 'has-third' : '')}>
        <ScoreTile label="YOU" audit={result.you} tone="you" />
        <span className="score-vs">VS</span>
        <ScoreTile label="RIVAL" audit={result.rival} tone="rival" />
        {result.third && <><span className="score-vs third-vs">VS</span><ScoreTile label="THIRD" audit={result.third} tone="third" /></>}
      </div>
      {result.third && <div className="triple-podium"><p className="eyebrow">TRIPLE THREAT / FINAL PODIUM</p>{[['YOU',result.you],['RIVAL',result.rival],['THIRD',result.third]].sort((a,b)=>(b[1] as Audit).score-(a[1] as Audit).score).map(([name,audit],index)=><div className={'podium-place place-'+(index+1)} key={name as string}><b>0{index+1} / {name as string}</b><strong>{(audit as Audit).score}</strong><span>{shortHost((audit as Audit).url)}</span></div>)}</div>}
      <div className="results-table-wrap"><table className="results-table"><thead><tr><th>ROUND</th><th>YOU</th><th>RIVAL</th>{result.third && <th>THIRD</th>}<th>EDGE</th></tr></thead><tbody>{roundSpecs.map((round, index) => {
        const a = result.you.rounds[index]?.score ?? 0
        const b = result.rival.rounds[index]?.score ?? 0
        const c = result.third?.rounds[index]?.score ?? 0
        const top = Math.max(a, b, result.third ? c : 0)
        const winner = [a, b, ...(result.third ? [c] : [])].filter((score) => score === top).length > 1 ? 'DRAW' : top === a ? 'YOU' : top === b ? 'RIVAL' : 'THIRD'
        return <tr key={round.name}><td><button type="button" className="score-row-link" onClick={() => setShowEvidence(true)}>{round.name}</button></td><td className="mono">{a}</td><td className="mono">{b}</td>{result.third && <td className="mono">{c}</td>}<td className="mono">{winner}</td></tr>
      })}</tbody></table></div>
      <div className="evidence-toggle-row"><button className="text-button" type="button" onClick={() => setShowEvidence((current) => !current)}>{showEvidence ? '− HIDE EVIDENCE' : '+ OPEN EVIDENCE DRAWER'} <span>({result.you.findings.length + result.rival.findings.length + (result.third?.findings.length || 0)} CHECKS)</span></button><button className="text-button" type="button" onClick={useRematch}>↗ NEW DUEL / RESET INPUTS</button></div>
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
        <div className="slider-control"><label htmlFor="traffic-range"><span>MONTHLY VISITORS</span><b className="mono">{num.format(traffic)}</b></label><input id="traffic-range" type="range" min="1000" max="100000" step="1000" value={traffic} style={{ '--range-progress': (((traffic - 1000) / 99000) * 100) + '%' } as CSSProperties} onChange={(event) => setTraffic(Number(event.target.value))} /><div className="range-labels"><span>1K</span><span>100K</span></div></div>
        <div className="slider-control"><label htmlFor="value-range"><span>VALUE PER CONVERSION</span><b className="mono">{currency.format(value)}</b></label><input id="value-range" type="range" min="5" max="500" step="5" value={value} style={{ '--range-progress': (((value - 5) / 495) * 100) + '%' } as CSSProperties} onChange={(event) => setValue(Number(event.target.value))} /><div className="range-labels"><span>$5</span><span>$500</span></div></div>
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
            <span className="plan-rank mono">{(index + 1).toString().padStart(2, '0')}</span><div><b>{item.name}</b><p>{item.site} / {item.evidence} / +{item.scoreGain} SCORE POINTS</p><small>{item.fix}</small>{item.flipDuel && <span className="flip-pill">FLIPS THE DUEL</span>}</div><span className="plan-impact mono">{item.impact}</span>
          </article>) : <div className="empty-plan"><b>NO LIVE FIX LIST YET.</b><p>Run a duel to populate this plot with failed checks and prioritized fixes from the actual response.</p><a href="#top">START A DUEL ↗</a></div>}
        </div>
      </div>
    </section>

    <section className="proof-section section-shell" id="proof">
      <div className="proof-heading">
        <div><p className="eyebrow">04 / PUBLIC PROOF</p><h2>THE SCOREBOARD<br /><em>STAYS OPEN.</em></h2></div>
        <p>Recent public match records from the live API. Scores use normalized checks and PageSpeed performance where available.</p>
      </div>
      {duels.length > 0 ? <div className="showcase-grid">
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
    <button className={"back-to-top"+(showBackToTop ? " is-visible" : "")} type="button" aria-label="Back to top" title="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}><ArrowUp aria-hidden="true" /></button>
  </main>
}
