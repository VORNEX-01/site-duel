import { chromium } from 'playwright'
const browser = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox'] })
try {
  const page = await browser.newPage()
  let calls = 0
  await page.route('**/api/leaderboard/', async route => {
    calls += 1
    if (calls === 1) await route.fulfill({ status: 503, contentType: 'application/json', body: '{"detail":"temporary"}' })
    else await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
  })
  await page.goto('http://127.0.0.1:4173', { waitUntil: 'domcontentloaded', timeout: 30000 })
  await page.waitForTimeout(2000)
  if (calls !== 2) throw new Error('Expected one retry after transient 503; observed ' + calls + ' requests')
  console.log(JSON.stringify({ test: 'frontend leaderboard retry on transient 5xx', firstResponse: 503, retryResponse: 200, requests: calls, result: 'PASS' }))
} finally { await browser.close() }
