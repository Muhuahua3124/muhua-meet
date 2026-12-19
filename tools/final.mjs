import puppeteer from 'puppeteer-core'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: 'new',
  args: ['--no-first-run', '--hide-scrollbars'],
  defaultViewport: { width: 1440, height: 900, deviceScaleFactor: 1 },
})
const page = await browser.newPage()
const log = []
page.on('console', (m) => log.push(`${m.type()}: ${m.text()}`))
page.on('pageerror', (e) => log.push('PAGEERROR ' + e.message))
page.on('requestfailed', (r) => log.push('REQFAIL ' + r.url()))

await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle0' })
await new Promise((r) => setTimeout(r, 3200))

const meta = await page.evaluate(async () => {
  await document.fonts.ready
  return {
    title: document.title,
    desc: document.querySelector('meta[name="description"]')?.content,
    og: document.querySelector('meta[property="og:image"]')?.content,
    fontSubset: document.fonts.check('300 16px "Noto Serif SC Subset"'),
    fontCormorant: document.fonts.check('300 16px "Cormorant Garamond"'),
    fonts: [...document.fonts].map((f) => f.family + ' ' + f.weight + ' ' + f.status),
    imgs: [...document.images].map((i) => ({ src: i.currentSrc.split('/').pop(), w: i.naturalWidth })),
  }
})

// footer back-to-top
await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }))
await new Promise((r) => setTimeout(r, 1200))
const footText = await page.evaluate(() => document.querySelector('.to-top')?.textContent?.trim())
await page.click('.to-top')
await new Promise((r) => setTimeout(r, 2400))
const topY = await page.evaluate(() => Math.round(window.scrollY))

// mobile menu aria + resize close
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 })
await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle0' })
await new Promise((r) => setTimeout(r, 2800))
await page.click('.menu-btn')
await new Promise((r) => setTimeout(r, 600))
const openLabel = await page.evaluate(() => document.querySelector('.menu-btn').getAttribute('aria-label'))
await page.setViewport({ width: 1200, height: 900, deviceScaleFactor: 1 })
await new Promise((r) => setTimeout(r, 700))
const closedOnResize = await page.evaluate(() => !document.querySelector('#mobile-menu'))

console.log(JSON.stringify({ meta, footText, topY, openLabel, closedOnResize, log }, null, 2))
await browser.close()
