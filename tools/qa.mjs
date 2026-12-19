import puppeteer from 'puppeteer-core'
import { mkdirSync } from 'node:fs'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const BASE = process.env.QA_URL || 'http://127.0.0.1:5173/?nointro&nolenis'
const WIDTH = Number(process.env.QA_W || 1440)
const HEIGHT = Number(process.env.QA_H || 900)
const TAG = process.env.QA_TAG || ''

mkdirSync('shots', { recursive: true })

const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: 'new',
  args: [
    '--no-first-run',
    '--hide-scrollbars',
    '--force-color-profile=srgb',
    '--font-render-hinting=none',
    '--disable-lcd-text',
  ],
  defaultViewport: { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 },
})

const page = await browser.newPage()
const errors = []
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message))

await page.goto(BASE, { waitUntil: 'networkidle0', timeout: 30000 })
await new Promise((r) => setTimeout(r, 2800))

const geo = await page.evaluate(() => {
  const g = (s) => {
    const el = document.querySelector(s)
    if (!el) return null
    const r = el.getBoundingClientRect()
    return {
      x: Math.round(r.x),
      y: Math.round(r.y),
      w: Math.round(r.width),
      h: Math.round(r.height),
      right: Math.round(r.right),
      bottom: Math.round(r.bottom),
    }
  }
  return {
    navInner: g('.nav-inner'),
    navLinks: g('.nav-links'),
    brand: g('.brand'),
    scrollW: document.documentElement.scrollWidth,
    innerW: window.innerWidth,
    heroFoot: g('.hero-foot'),
    heroMeta: g('.hero-meta'),
    sections: [...document.querySelectorAll('section[id]')].map((s) => ({
      id: s.id,
      top: Math.round(s.getBoundingClientRect().top + window.scrollY),
      h: Math.round(s.getBoundingClientRect().height),
    })),
  }
})

console.log(JSON.stringify({ geo, errors }, null, 2))

await page.screenshot({ path: `shots/${TAG}01-hero.png` })

const sections = ['#about', '#likes', '#aesthetic', '#contact']
for (let i = 0; i < sections.length; i++) {
  await page.evaluate((sel) => {
    const el = document.querySelector(sel)
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY, behavior: 'instant' })
  }, sections[i])
  await new Promise((r) => setTimeout(r, 1900))
  await page.screenshot({ path: `shots/${TAG}0${i + 2}-${sections[i].slice(1)}.png` })
}

await browser.close()
