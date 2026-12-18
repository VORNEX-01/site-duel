import type { RoundSpec } from './types'

export const api = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '')
export async function fetchJsonWithRetry<T>(url: string, init: RequestInit = {}, attempts = 3): Promise<T> {
  let lastError = new Error('The arena is warming up. Please try again.')
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    let response: Response
    let raw = ''
    try {
      response = await fetch(url, init)
      raw = await response.text()
    } catch (error) {
      lastError = error instanceof Error ? error : new Error('Network request failed.')
      if (attempt === attempts - 1) throw lastError
      await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)))
      continue
    }
    const contentType = response.headers.get('content-type') || ''
    let data: unknown = null
    if (contentType.toLowerCase().includes('application/json') && raw.trim()) {
      try { data = JSON.parse(raw) } catch { lastError = new Error('The API returned malformed JSON.') }
    } else {
      lastError = new Error('The API is warming up and returned a temporary non-JSON response.')
    }
    if (response.ok && data !== null) return data as T
    const detail = data && typeof data === 'object' && 'detail' in data ? String((data as { detail: unknown }).detail) : ''
    if (response.status < 500 && data !== null) throw new Error(detail || 'The audit could not be completed.')
    lastError = new Error(detail || 'The arena is warming up (HTTP ' + response.status + ').')
    if (attempt === attempts - 1) throw lastError
    await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)))
  }
  throw lastError
}

export const roundSpecs: RoundSpec[] = [
  { name: 'Performance', measure: 'Response time, TTFB, compression, cache policy and payload size.', note: 'Speed is measured from the fetched response and PageSpeed where available.' },
  { name: 'SEO', measure: 'Title, meta description, canonical URL, H1, image alt, sitemap and structured data.', note: 'Only signals visible in the fetched page are scored.' },
  { name: 'Security', measure: 'HTTPS plus transport, framing, content, referrer and permissions headers.', note: 'A missing header is shown with its evidence and a specific fix.' },
  { name: 'Mobile & Access', measure: 'Viewport declaration and document language, plus PageSpeed accessibility signals.', note: 'Mobile performance and accessibility results stay separate from the baseline score.' },
  { name: 'Tech & Trust', measure: 'Discoverable contact, about, privacy and terms signals.', note: 'A small set of verifiable trust signals, not an arbitrary trust rating.' },
]
export const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
export const num = new Intl.NumberFormat('en-US')
export const shortHost = (value: string) => {
  try { return new URL(value).hostname.replace(/^www\./, '') } catch { return value }
}
export const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

export const revenueAtRisk = (visitors: number, valuePerConversion: number, gap = 0.01) => Math.max(0, visitors) * Math.max(0, valuePerConversion) * Math.max(0, gap)
export const calculateScoreGain = (weight: number, totalWeight: number, psiBlended = false, roundCount = 5) => totalWeight <= 0 || roundCount <= 0 ? 0 : Math.round((weight / totalWeight) * (100 / roundCount) / (psiBlended ? 2 : 1) * 10) / 10
