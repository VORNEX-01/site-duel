import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const root = path.resolve(process.cwd(), '..')
const out = path.join(root, 'docs', 'screenshots')
await mkdir(out, { recursive: true })
const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 1050 } })
const consoleErrors = []
page.on('pageerror', (error) => consoleErrors.push(error.message))
try {
  await page.goto('https://site-duel.pages.dev', { waitUntil: 'domcontentloaded', timeout: 30000 })
  await page.waitForSelector('.start-button', { timeout: 20000 })
  await page.locator('input[aria-label="Your website URL"]').fill('https://example.com')
  await page.locator('input[aria-label="Rival website URL"]').fill('https://google.com')
  const responsePromise = page.waitForResponse(
    (response) => response.url().includes('/api/duels/') && response.request().method() === 'POST',
    { timeout: 95000 },
  )
  await page.locator('.start-button').click()
  const response = await responsePromise
  const payload = await response.json()
  if (!response.ok()) throw new Error('Live duel returned HTTP ' + response.status())
  await page.waitForSelector('.results-section', { timeout: 10000 })
  await page.waitForFunction(() => {
    const title = document.querySelector('.results-heading h2')?.textContent || ''
    return /WINS|DEAD HEAT/.test(title)
  }, null, { timeout: 10000 })
  const resultUi = await page.evaluate(() => ({
    heading: document.querySelector('.results-heading h2')?.textContent?.trim(),
    tiles: Array.from(document.querySelectorAll('.score-tile')).map((node) => ({
      label: node.querySelector('.score-tile-label')?.textContent?.trim(),
      score: node.querySelector('strong')?.textContent?.trim(),
      site: node.querySelector('.score-host')?.textContent?.trim(),
    })),
    roundRows: document.querySelectorAll('.results-table tbody tr').length,
  }))
  if (resultUi.roundRows !== 5 || resultUi.tiles.length !== 2) throw new Error('Scoreboard UI incomplete.')
  const expected = Math.round(
    payload.you.rounds.reduce((sum, item) => sum + item.score, 0) / payload.you.rounds.length,
  )
  if (payload.you.score !== expected) throw new Error('Overall score mismatch for YOU.')
  await page.screenshot({ path: path.join(out, 'live-duel-result.png'), fullPage: true, animations: 'disabled' })
  const report = {
    httpStatus: response.status(),
    slug: payload.slug,
    winner: payload.winner,
    margin: payload.margin,
    scores: { you: payload.you.score, rival: payload.rival.score },
    rounds: { you: payload.you.rounds.map((item) => item.score), rival: payload.rival.rounds.map((item) => item.score) },
    ui: resultUi,
    overallScoreMathVerified: true,
    consoleErrors,
  }
  await writeFile(path.join(out, 'live-duel-qa.json'), JSON.stringify(report, null, 2))
  console.log(JSON.stringify(report, null, 2))
} finally {
  await browser.close()
}
