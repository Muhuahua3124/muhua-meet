import puppeteer from 'puppeteer-core'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const BASE = process.env.QA_URL || 'http://127.0.0.1:5173/?nointro&nolenis'
const W = Number(process.env.QA_W || 1440)
const H = Number(process.env.QA_H || 900)
const TAG = process.env.QA_TAG || ''

const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: 'new',
  args: ['--no-first-run', '--hide-scrollbars', '--force-color-profile=srgb'],
  defaultViewport: { width: W, height: H, deviceScaleFactor: 1 },
})
const page = await browser.newPage()
const errors = []
page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))

await page.goto(BASE, { waitUntil: 'networkidle0', timeout: 30000 })
await new Promise((r) => setTimeout(r, 2500))

const tops = await page.evaluate(() =>
  Object.fromEntries(
    [...document.querySelectorAll('section[id]')].map((s) => [
      s.id,
      Math.round(s.getBoundingClientRect().top + window.scrollY),
    ]),
  ),
)

const shots = [
  ['10-about-mid', tops.about + 720],
  ['11-about-low', tops.about + 1450],
  ['12-likes-low', tops.likes + 620],
  ['13-aes-mid', tops.aesthetic + 560],
  ['14-aes-low', tops.aesthetic + 1500],
  ['15-contact-low', tops.contact + 520],
]

for (const [name, y] of shots) {
  await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y)
  await new Promise((r) => setTimeout(r, 1700))
  await page.screenshot({ path: `shots/${TAG}${name}.png` })
}

await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }))
await new Promise((r) => setTimeout(r, 1400))
await page.screenshot({ path: `shots/${TAG}16-footer.png` })

console.log(JSON.stringify({ tops, errors }, null, 2))
await browser.close()
