import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, PointerEvent } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { Audit, DuelResult, PublicDuel, PlanItem, HistoryEntry } from '../types'
import { api, fetchJsonWithRetry, roundSpecs, shortHost, clamp, revenueAtRisk, calculateScoreGain } from '../lib'

export function useSiteDuel() {
  const root = useRef<HTMLElement>(null)
  const startButton = useRef<HTMLButtonElement>(null)
  const resultAnchor = useRef<HTMLElement>(null)
  const [you, setYou] = useState('')
  const [rival, setRival] = useState('')
  const [third, setThird] = useState('')
  const [thirdEnabled, setThirdEnabled] = useState(false)
  const [publicOptIn, setPublicOptIn] = useState(false)
  const [loading, setLoading] = useState(false)
  const [jobProgress, setJobProgress] = useState<{site:string;check:string;round:string;status:string;passed:boolean;evidence:string}[]>([])
  const [jobComplete, setJobComplete] = useState(false)
  const [jobTotalChecks, setJobTotalChecks] = useState(44)
  const [result, setResult] = useState<DuelResult | null>(() => { try { return JSON.parse(window.localStorage.getItem('site-duel-last-result') || 'null') as DuelResult | null } catch { return null } })
  const [publicPlan, setPublicPlan] = useState<DuelResult | null>(null)
  const [error, setError] = useState('')
  const [dark, setDark] = useState(() => window.localStorage.getItem('site-duel-theme') === 'dark')
  const [activeRound, setActiveRound] = useState(0)
  const [duels, setDuels] = useState<PublicDuel[]>([])
  const [archiveLoading, setArchiveLoading] = useState(true)
  const [traffic, setTraffic] = useState(12000)
  const [value, setValue] = useState(85)
  const [showEvidence, setShowEvidence] = useState(false)
  const [use3dArena] = useState(() => { try { return !window.matchMedia('(prefers-reduced-motion: reduce)').matches && !window.matchMedia('(max-width: 840px)').matches && Boolean(document.createElement('canvas').getContext('webgl2')) } catch { return false } })
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [history, setHistory] = useState<HistoryEntry[]>(() => { try { return JSON.parse(window.localStorage.getItem('site-duel-history') || '[]') as HistoryEntry[] } catch { return [] } })

  const latest = duels[0]
  const arenaPending = archiveLoading && !latest && !result
  const arenaScores = result
    ? [result.you.score, result.rival.score]
     : latest ? [latest.you_score, latest.rival_score] : [0, 0]
  const arenaNames = result
    ? [shortHost(result.you.url), shortHost(result.rival.url)]
    : latest ? [shortHost(latest.you_url), shortHost(latest.rival_url)] : ['YOU', 'RIVAL']
  const monthlyLoss = revenueAtRisk(traffic, value)
  const activeDuelName = arenaPending ? 'CONNECTING TO PUBLIC SCOREBOARD' : latest ? shortHost(latest.you_url) + ' / ' + shortHost(latest.rival_url) : 'NO PUBLIC DUEL YET'

  const planItems = useMemo<PlanItem[]>(() => {
    const source = result || publicPlan
    if (!source) return []
    const audits: [string, Audit][] = [['YOU', source.you], ['RIVAL', source.rival], ...(source.third ? [['THIRD', source.third] as [string, Audit]] : [])]
    const items = audits.flatMap(([site, audit]) => (audit.findings || [])
      .filter((finding) => !finding.passed)
      .map((finding) => {
        const weight = finding.weight || Math.max(1, finding.points)
        const round = audit.rounds.find((item) => item.findings.some((check) => check.name === finding.name))
        const possible = round?.findings.reduce((sum, check) => sum + (check.weight || Math.max(1, check.points)), 0) || weight
        const psiBlend = round?.name === 'Performance' && audit.psi?.available ? 2 : 1
        const scoreGain = calculateScoreGain(weight, possible, psiBlend === 2)
        const topScore = Math.max(source.you.score, source.rival.score, source.third?.score || 0)
        const gap = topScore - audit.score
        const effort = /content-security-policy|structured data|sitemap/i.test(finding.name) ? 4
          : /canonical|meta description|page title|viewport|lang/i.test(finding.name) ? 1
            : /cache|compression|response size/i.test(finding.name) ? 2 : 3
        return {
          site, name: finding.name, evidence: finding.evidence, fix: finding.fix,
          weight, effort, scoreGain, flipDuel: scoreGain >= gap && gap > 0, impact: clamp(Math.round(weight * 7.5 + 20), 25, 96),
        }
      }))
    return items.sort((a, b) => (b.impact / b.effort) - (a.impact / a.effort)).slice(0, 8)
  }, [result, publicPlan])

  useEffect(() => {
    fetchJsonWithRetry<{ status: string }>(api + '/health/', { headers: { Accept: 'application/json' } }).catch(() => undefined)
    fetchJsonWithRetry<PublicDuel[]>(api + '/api/leaderboard/', { headers: { Accept: 'application/json' } })
      .then((items) => {
        const matches = Array.isArray(items) ? items : []
        setDuels(matches)
        setArchiveLoading(false)
        if (matches[0]?.slug) {
          fetchJsonWithRetry<DuelResult>(api + '/api/duels/' + encodeURIComponent(matches[0].slug) + '/', { headers: { Accept: 'application/json' } })
            .then((match) => setPublicPlan(match))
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
        setPaletteOpen((current) => !current)
      }
      if (event.key === 'Escape') setPaletteOpen(false)
      if (event.altKey && ['1','2','3','4'].includes(event.key)) {
        const targets = ['rounds','cost','win-plan','proof']
        document.getElementById(targets[Number(event.key)-1])?.scrollIntoView({behavior:'smooth'})
      }
      if (event.key === '/' && !['INPUT','TEXTAREA'].includes((event.target as HTMLElement).tagName)) {
        event.preventDefault()
        document.querySelector<HTMLInputElement>('input[aria-label="Your website URL"]')?.focus()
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
    let jobEvents: EventSource | null = null
    try {
      const body: { you: string; rival: string; third?: string; public?: boolean } = { you, rival, public: publicOptIn }
      if (thirdEnabled && third.trim()) body.third = third.trim()
      setJobProgress([])
      setJobComplete(false)
      setJobTotalChecks((thirdEnabled && third.trim() ? 3 : 2) * 23)
      const job = await fetchJsonWithRetry<{id:string;status:string}>(api + '/api/jobs/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(30000),
      }, 3)
      let data: DuelResult | null = null
      const events = new EventSource(api + '/api/jobs/' + job.id + '/events/')
      jobEvents = events
      events.addEventListener('progress', (event) => {
        try { setJobProgress((JSON.parse((event as MessageEvent).data) as {progress:typeof jobProgress}).progress || []) } catch { /* polling remains the fallback */ }
      })
      for (let attempt = 0; attempt < 160; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 650))
        const state = await fetchJsonWithRetry<{status:string;progress:{site:string;check:string;round:string;status:string;passed:boolean;evidence:string}[];result:DuelResult|null;error:string}>(api + '/api/jobs/' + job.id + '/', { headers: { Accept: 'application/json' } }, 3)
        setJobProgress(state.progress || [])
        if (state.status === 'complete' && state.result) { data = state.result; setJobComplete(true); break }
        if (state.status === 'failed') throw new Error(state.error || 'The audit job failed.')
      }
      events.close()
      if (!data) throw new Error('The audit is taking longer than expected. The job is still being processed; retry shortly.')
      await new Promise((resolve) => setTimeout(resolve, 600))
      setResult(data)
      setPublicPlan(data)
      window.localStorage.setItem('site-duel-last-result', JSON.stringify(data))
      const historyEntry: HistoryEntry = { slug:data.slug, youScore:data.you.score, rivalScore:data.rival.score, youRounds:data.you.rounds.map((item)=>item.score), rivalRounds:data.rival.rounds.map((item)=>item.score), winner:data.winner }
      setHistory((current) => { const next=[historyEntry,...current.filter((item)=>item.slug!==data.slug)].slice(0,5); window.localStorage.setItem('site-duel-history',JSON.stringify(next)); return next })
      fetchJsonWithRetry<PublicDuel[]>(api + '/api/leaderboard/', { headers: { Accept: 'application/json' } })
        .then((items) => setDuels(Array.isArray(items) ? items : []))
        .catch(() => undefined)
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'The audit could not be completed.'
      setError(message.includes('Timeout') ? 'The audit took too long. Retry with sites that respond consistently.' : message)
      if (/warming up|non-json|malformed json|network request/i.test(message)) setError('Warming up the arena — the API is starting or recovering. Please retry in a moment.')
    } finally {
      jobEvents?.close()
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
    if (loading) return
    setResult(null)
    setPublicPlan(null)
    setYou('')
    setRival('')
    setThird('')
    setThirdEnabled(false)
    setJobProgress([])
    setJobComplete(false)
    setError('')
    setShowEvidence(false)
    window.localStorage.removeItem('site-duel-last-result')
    window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    window.setTimeout(() => document.querySelector<HTMLInputElement>('input[aria-label="Your website URL"]')?.focus(), 0)
  }

  const completedChecks = jobProgress.filter((item) => item.status === 'complete').length
  const duelProgress = jobTotalChecks > 0 ? Math.min(100, Math.round(completedChecks / jobTotalChecks * 100)) : 0
  const currentCheck = [...jobProgress].reverse().find((item) => item.status === 'running')?.check || 'Waiting for next real check event'

  return { root, startButton, resultAnchor, you, setYou, rival, setRival, third, setThird, thirdEnabled, setThirdEnabled, loading, result, publicPlan, setPublicPlan, error, dark, activeRound, duels, archiveLoading, traffic, setTraffic, value, setValue, showEvidence, setShowEvidence, publicOptIn, setPublicOptIn, jobProgress, jobComplete, jobTotalChecks, completedChecks, duelProgress, currentCheck, latest, arenaPending, arenaScores, arenaNames, activeDuelName, planItems, monthlyLoss, runDuel, toggleTheme, magneticMove, magneticReset, evidenceAudits, useRematch, use3dArena, paletteOpen, setPaletteOpen, history }
}
