import { chromium } from 'playwright'
import { resolve } from 'node:path'

const output = resolve(process.cwd(), '..', 'docs', 'screenshots')
const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  args: ['--no-sandbox'],
})

try {
  const desktop = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 2,
    colorScheme: 'light',
  })
  await desktop.goto('https://site-duel.pages.dev', { waitUntil: 'networkidle', timeout: 45000 })
  await desktop.evaluate(() => document.fonts.ready)
  await desktop.waitForSelector('.start-button')
  await desktop.screenshot({ path: resolve(output, 'landing-1440.png'), animations: 'disabled' })
  await desktop.locator('.theme-toggle').click()
  await desktop.waitForTimeout(250)
  await desktop.screenshot({ path: resolve(output, 'landing-1440-dark.png'), animations: 'disabled' })

  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  })
  await mobile.goto('https://site-duel.pages.dev', { waitUntil: 'networkidle', timeout: 45000 })
  await mobile.evaluate(() => document.fonts.ready)
  await mobile.waitForSelector('.start-button')
  await mobile.screenshot({ path: resolve(output, 'landing-375.png'), animations: 'disabled' })

  console.log('Captured sharp 2x desktop light/dark and mobile landing screenshots.')
} finally {
  await browser.close()
}
