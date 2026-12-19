import puppeteer from 'puppeteer-core'
const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  headless: 'new',
  args: ['--no-first-run', '--hide-scrollbars'],
  defaultViewport: { width: 390, height: 844, deviceScaleFactor: 2 },
})
const page = await browser.newPage()
await page.goto('http://127.0.0.1:5173/?nointro&nolenis', { waitUntil: 'networkidle0' })
await new Promise(r => setTimeout(r, 2200))
const tops = await page.evaluate(() => {
  const o = {}
  document.querySelectorAll('section[id]').forEach(s => { o[s.id] = Math.round(s.getBoundingClientRect().top + window.scrollY) })
  return o
})
const go = async (y, name) => {
  await page.evaluate(v => window.scrollTo(0, v), y)
  await new Promise(r => setTimeout(r, 700))
  await page.screenshot({ path: `shots/${name}.png` })
}
await go(tops.about + 380, 'gm-about')
await go(tops.work + 360, 'gm-work')
console.log(JSON.stringify(tops))
await browser.close()
