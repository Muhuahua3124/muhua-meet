import puppeteer from 'puppeteer-core'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const BASE = 'http://127.0.0.1:5173/'
const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: 'new',
  args: ['--no-first-run', '--hide-scrollbars'],
  defaultViewport: { width: 1440, height: 900, deviceScaleFactor: 1 },
})
const page = await browser.newPage()
const errors = []
page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message))
page.on('console', (m) => m.type() === 'error' && errors.push('CONSOLE ' + m.text()))

// 1. intro + nav click with Lenis
await page.goto(BASE, { waitUntil: 'networkidle0' })
await new Promise((r) => setTimeout(r, 2800))
const intro = await page.evaluate(() => {
  const el = document.querySelector('.intro')
  return { cls: el.className, transform: getComputedStyle(el).transform }
})

await page.click('.nav-link[href="#likes"]')
await new Promise((r) => setTimeout(r, 2200))
const afterNav = await page.evaluate(() => {
  const likesTop = document.querySelector('#likes').getBoundingClientRect().top + window.scrollY
  return { scrollY: Math.round(window.scrollY), likesTop: Math.round(likesTop), delta: Math.round(window.scrollY - likesTop) }
})
await page.screenshot({ path: 'shots/f1-likes-after-nav.png' })

// 2. hover a likes row
await page.hover('.likes-row:nth-child(2)')
await new Promise((r) => setTimeout(r, 900))
const hover = await page.evaluate(() => {
  const row = document.querySelector('.likes-row:nth-child(2)')
  const title = getComputedStyle(row.querySelector('.row-title'))
  const after = getComputedStyle(row, '::after')
  return { titleTransform: title.transform, underline: after.transform }
})
await page.screenshot({ path: 'shots/f2-likes-hover.png' })

// 3. contact
await page.click('.nav-link[href="#contact"]')
await new Promise((r) => setTimeout(r, 2200))
await page.screenshot({ path: 'shots/f3-contact.png' })

// 4. mobile menu
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 })
await page.goto(BASE, { waitUntil: 'networkidle0' })
await new Promise((r) => setTimeout(r, 2600))
await page.click('.menu-btn')
await new Promise((r) => setTimeout(r, 700))
const menu = await page.evaluate(() => {
  const m = document.querySelector('.menu')
  return { open: !!m, overflow: document.documentElement.style.overflow, links: document.querySelectorAll('.menu-link').length }
})
await page.screenshot({ path: 'shots/f4-mobile-menu.png' })
await page.keyboard.press('Escape')
await new Promise((r) => setTimeout(r, 900))
const closed = await page.evaluate(() => !document.querySelector('.menu'))

// 5. reduced motion
const page2 = await browser.newPage()
await page2.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
await page2.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 })
await page2.goto(BASE, { waitUntil: 'networkidle0' })
await new Promise((r) => setTimeout(r, 1500))
const rm = await page2.evaluate(() => ({
  introDisplay: getComputedStyle(document.querySelector('.intro')).display,
  heroTitleOpacity: getComputedStyle(document.querySelector('.hero-title')).opacity,
  metaOpacity: getComputedStyle(document.querySelector('.hero-meta')).opacity,
  aboutLead: getComputedStyle(document.querySelector('.about-body p')).opacity,
}))
await page2.screenshot({ path: 'shots/f5-reduced-motion.png' })

console.log(JSON.stringify({ intro, afterNav, hover, menu, closed, rm, errors }, null, 2))
await browser.close()
