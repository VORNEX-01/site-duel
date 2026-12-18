import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const baseUrl = process.env.SITE_DUEL_QA_URL || 'https://site-duel.pages.dev'
const output = path.resolve(process.cwd(), '..', 'docs', 'screenshots')
await mkdir(output, { recursive: true })
const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
})
const results = { url: baseUrl, viewports: [], contrast: {}, interactions: {} }

async function auditContrast(page, theme) {
  await page.evaluate((mode) => { document.documentElement.dataset.theme = mode }, theme)
  await page.waitForTimeout(120)
  return page.evaluate(() => {
    const parse = (value) => {
      if (!value || value === 'none') return null
      if (value.startsWith('rgb')) {
        const start = value.indexOf('(') + 1
        const end = value.lastIndexOf(')')
        const parts = value.slice(start, end).split(',').map((part) => Number.parseFloat(part.trim()))
        return [parts[0], parts[1], parts[2], parts.length > 3 ? parts[3] : 1]
      }
      if (value.startsWith('#')) {
        const raw = value.slice(1)
        const hex = raw.length === 3 ? raw.split('').map((x) => x + x).join('') : raw
        return [parseInt(hex.slice(0,2),16),parseInt(hex.slice(2,4),16),parseInt(hex.slice(4,6),16),1]
      }
      return null
    }
    const composite = (front, back) => {
      const alpha = front[3]
      return [0,1,2].map((i) => front[i] * alpha + back[i] * (1 - alpha)).concat(1)
    }
    const luminance = (rgb) => {
      const values = rgb.slice(0,3).map((value) => {
        const channel = value / 255
        return channel <= .04045 ? channel / 12.92 : Math.pow((channel + .055) / 1.055, 2.4)
      })
      return .2126 * values[0] + .7152 * values[1] + .0722 * values[2]
    }
    const ratio = (a,b) => {
      const values = [luminance(a),luminance(b)].sort((x,y) => y-x)
      return (values[0] + .05) / (values[1] + .05)
    }
    const themeBg = parse(getComputedStyle(document.querySelector('.app')).backgroundColor) || [236,232,223,1]
    const backgroundFor = (el) => {
      let bg = themeBg
      const chain = []
      let node = el
      while (node && node !== document.documentElement) { chain.push(node); node = node.parentElement }
      for (const item of chain.reverse()) {
        const parsed = parse(getComputedStyle(item).backgroundColor)
        if (parsed && parsed[3] > 0) bg = composite(parsed,bg)
      }
      return bg
    }
    const nodes = Array.from(document.querySelectorAll('body *')).filter((el) => {
      const text = Array.from(el.childNodes).some((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim())
      const rect = el.getBoundingClientRect()
      const style = getComputedStyle(el)
      return text && rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none'
    })
    const failures = []
    for (const el of nodes) {
      const style = getComputedStyle(el)
      const svg = el.tagName.toLowerCase() === 'text'
      const fg = parse(svg ? style.fill : style.color)
      if (!fg || style.opacity === '0') continue
      const bg = backgroundFor(el)
      const size = Number.parseFloat(style.fontSize)
      const weight = Number.parseInt(style.fontWeight,10) || 400
      const large = size >= 24 || (size >= 18.66 && weight >= 700)
      const minimum = large ? 3 : 4.5
      const actual = ratio(fg,bg)
      if (actual + .015 < minimum) {
        failures.push({
          text: (el.textContent || '').trim().split('\n').join(' ').slice(0,90),
          tag: el.tagName.toLowerCase(),
          foreground: style.color,
          fill: svg ? style.fill : undefined,
          background: 'rgb(' + bg.slice(0,3).map(Math.round).join(',') + ')',
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          ratio: Number(actual.toFixed(2)),
          required: minimum,
        })
      }
    }
    const placeholders = Array.from(document.querySelectorAll('input[placeholder]')).filter((el) => {
      const rect = el.getBoundingClientRect()
      return rect.width > 0 && rect.height > 0
    })
    const placeholderFailures = []
    for (const el of placeholders) {
      const style = getComputedStyle(el, '::placeholder')
      const fg = parse(style.color)
      if (!fg) continue
      const bg = backgroundFor(el)
      const actual = ratio(fg,bg)
      if (actual < 4.5) placeholderFailures.push({
        text: el.placeholder, tag: 'input::placeholder',
        foreground: style.color,
        background: 'rgb(' + bg.slice(0,3).map(Math.round).join(',') + ')',
        ratio: Number(actual.toFixed(2)), required: 4.5,
      })
    }
    return {
      checkedTextNodes: nodes.length,
      checkedPlaceholders: placeholders.length,
      failures: failures.concat(placeholderFailures),
    }
  })
}

try {
  for (const width of [375,768,1440]) {
    const page = await browser.newPage({ viewport: { width, height: 980 }, deviceScaleFactor: 1 })
    await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 30000 })
    await page.waitForSelector('.arena-svg, .arena-3d canvas', { timeout: 15000 })
    await page.waitForFunction(
      () => document.querySelectorAll('.showcase-card').length >= 3
        && document.querySelectorAll('.ticker-item').length >= 6,
      null,
      { timeout: 20000 },
    ).catch(() => undefined)
    await page.waitForFunction(() => document.querySelectorAll('.plan-row').length > 0, null, { timeout: 12000 }).catch(() => undefined)
    const dimensions = await page.evaluate(() => ({
      width: innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      documentHeight: document.documentElement.scrollHeight,
      horizontalOverflow: document.documentElement.scrollWidth > innerWidth + 1,
      hero: Math.round(document.querySelector('.hero').getBoundingClientRect().height),
      arena: Math.round(document.querySelector('.arena-3d, .arena-shell').getBoundingClientRect().width),
      roundGrid: Math.round(document.querySelector('.round-section').getBoundingClientRect().width),
      publicTickerItems: document.querySelectorAll('.ticker-item').length,
      showcaseCards: document.querySelectorAll('.showcase-card').length,
      winPlanRows: document.querySelectorAll('.plan-row').length,
      impactPlotPoints: document.querySelectorAll('.plot-point').length,
    }))
    await page.screenshot({ path: path.join(output, 'landing-' + width + '.png'), fullPage: true, animations: 'disabled' })
    if (width === 375) await page.locator('.arena-svg').screenshot({ path: path.join(output, 'mobile-2d-arena.png') })
    results.viewports.push(dimensions)
    await page.close()
  }

  const page = await browser.newPage({ viewport: { width: 1440, height: 980 } })
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 30000 })
  await page.waitForSelector('.arena-svg, .arena-3d canvas')
  await page.waitForTimeout(700)
  results.contrast.light = await auditContrast(page, 'light')
  results.contrast.dark = await auditContrast(page, 'dark')
  await page.screenshot({ path: path.join(output, 'landing-1440-dark.png'), fullPage: true, animations: 'disabled' })
  await page.evaluate(() => { document.documentElement.dataset.theme = 'light' })
  const before = await page.locator('.meter-output strong').innerText()
  await page.locator('#traffic-range').focus()
  await page.keyboard.press('End')
  await page.waitForTimeout(100)
  const after = await page.locator('.meter-output strong').innerText()
  await page.locator('.third-link').click()
  results.interactions = {
    revenueMeterUpdates: before !== after,
    revenueBefore: before,
    revenueAfter: after,
    thirdFighterToggle: await page.locator('.third-field').count() === 1,
  }
  await page.close()

  await writeFile(path.join(output, 'visual-qa.json'), JSON.stringify(results,null,2))
  console.log(JSON.stringify(results,null,2))
} finally {
  await browser.close()
}
