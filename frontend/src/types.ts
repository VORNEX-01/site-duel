export type Finding = {
  name: string
  passed: boolean
  severity: string
  evidence: string
  explanation?: string
  fix: string
  points: number
  weight?: number
}
export type AuditRound = {
  name: string
  score: number
  findings: Finding[]
  baseline_score?: number
  psi_performance?: number
  psi_evidence?: Record<string, { scores?: Record<string, number | null>; metrics?: Record<string, { value: string | null }> }>
}
export type Audit = {
  url: string
  final_url?: string
  score: number
  rounds: AuditRound[]
  findings: Finding[]
  metrics?: { response_ms?: number; bytes?: number; status?: number }
  psi?: { available: boolean; data?: Record<string, { scores?: Record<string, number | null>; metrics?: Record<string, { value: string | null }> }> }
}
export type DuelResult = {
  slug: string
  you: Audit
  rival: Audit
  third?: Audit | null
  winner: string
  margin: number
  methodology: string
}
export type PublicDuel = {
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
export type RoundSpec = { name: string; measure: string; note: string }
export type PlanItem = { site: string; name: string; evidence: string; fix: string; impact: number; effort: number; weight: number; scoreGain: number; flipDuel: boolean }
export type HistoryEntry = { slug: string; youScore: number; rivalScore: number; youRounds: number[]; rivalRounds: number[]; winner: string }
