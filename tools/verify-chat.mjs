// 端到端验证：导航账号入口 / 登录注册 / 会客厅聊天 / 移动端抽屉
// 用法：先 `npm run dev`，再 `node tools/verify-chat.mjs`
import puppeteer from 'puppeteer-core'
import { mkdirSync } from 'node:fs'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const BASE = process.env.QA_URL || 'http://127.0.0.1:5173/?nointro&nolenis'

mkdirSync('shots', { recursive: true })

const results = []
const consoleErrors = []
const ok = (name, pass, detail = '') => {
  results.push({ name, pass, detail })
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`)
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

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
})

function wire(page, label) {
  page.on('console', (m) => {
    if (m.type() === 'error') {
      const text = m.text()
      if (/ERR_CONNECTION_REFUSED|Failed to load resource/.test(text)) return
      consoleErrors.push(`[${label}] ${text}`)
    }
  })
  page.on('pageerror', (e) => consoleErrors.push(`[${label}] PAGEERROR ${e.message}`))
}

async function waitVisible(page, selector, timeout = 8000) {
  await page.waitForSelector(selector, { visible: true, timeout })
}

async function typeInto(page, selector, value) {
  await page.click(selector)
  await page.type(selector, value, { delay: 10 })
}

/* ------------------------------------------------------------------ desktop */

const page = await browser.newPage()
wire(page, 'desktop')
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 })
await page.goto(BASE, { waitUntil: 'networkidle0', timeout: 30000 })
await sleep(1200)

// 1. 导航结构
const navInfo = await page.evaluate(() => {
  const links = [...document.querySelectorAll('.nav-links .nav-link')].map((el) => el.innerText.replace(/\s+/g, ' ').trim())
  const btn = document.querySelector('.nav-account .account-btn')
  return {
    links,
    accountText: btn ? btn.innerText.replace(/\s+/g, ' ').trim() : null,
    innerWidth: window.innerWidth,
    navRight: Math.round(document.querySelector('.nav-inner').getBoundingClientRect().right),
    linksRight: Math.round(document.querySelector('.nav-links').getBoundingClientRect().right),
    accountRight: Math.round(document.querySelector('.nav-account').getBoundingClientRect().right),
    scrollW: document.documentElement.scrollWidth,
  }
})
ok('导航含 5 项且最后一项是会客', navInfo.links.length === 5 && navInfo.links[4].includes('会客'), JSON.stringify(navInfo.links))
ok('未登录时导航显示登录按钮', /登录/.test(navInfo.accountText || ''), navInfo.accountText)
ok('桌面端导航无横向溢出', navInfo.linksRight <= navInfo.accountRight && navInfo.scrollW <= navInfo.innerWidth, `scrollW=${navInfo.scrollW} innerW=${navInfo.innerWidth}`)
await page.screenshot({ path: 'shots/chat-01-nav-desktop.png' })

// 2. 点「会客」→ 未登录弹出登录框
await page.evaluate(() => {
  const link = [...document.querySelectorAll('.nav-links .nav-link')].at(-1)
  link.click()
})
await waitVisible(page, '.auth .auth-panel')
await sleep(500)
const authInfo = await page.evaluate(() => ({
  mode: document.querySelector('.auth-tab.is-active .tab-cn')?.textContent.trim(),
  title: document.querySelector('.auth-title')?.innerText.replace(/\s+/g, ''),
  overflow: document.documentElement.style.overflow,
  tabCount: document.querySelectorAll('.auth-tab').length,
}))
ok('未登录点会客弹出登录弹窗', authInfo.mode === '登录', JSON.stringify(authInfo))
ok('弹窗打开时锁定页面滚动', authInfo.overflow === 'hidden', `overflow=${authInfo.overflow}`)
await page.screenshot({ path: 'shots/chat-02-auth-login.png' })

// 3. 切注册并提交
await page.click('.auth-tab:nth-of-type(2)')
await sleep(450)
const registerMode = await page.evaluate(() => document.querySelector('.auth-tab.is-active .tab-cn')?.textContent.trim())
ok('切换到注册 tab', registerMode === '注册', registerMode)
await typeInto(page, 'input[name=name]', '测试住客')
await typeInto(page, 'input[name=email]', `guest-${Date.now()}@example.com`)
await typeInto(page, 'input[name=password]', 'muhua12345')
await page.screenshot({ path: 'shots/chat-03-auth-register.png' })
await page.click('.auth-submit')
await waitVisible(page, '.chat')

// 4. 注册成功后自动进入会客厅
await sleep(700)
const chatInfo = await page.evaluate(() => ({
  hasChat: !!document.querySelector('.chat'),
  emptyTitle: document.querySelector('.chat-empty-title')?.textContent.trim(),
  demo: !!document.querySelector('.composer-demo'),
  overflow: document.documentElement.style.overflow,
  user: document.querySelector('.chat-user-name')?.textContent.trim(),
  suggestionCount: document.querySelectorAll('.suggest-chip').length,
  composerFocused: document.activeElement?.classList.contains('composer-input'),
}))
ok('注册成功后自动打开会客厅', chatInfo.hasChat && chatInfo.emptyTitle === '有什么想聊的？', JSON.stringify(chatInfo))
ok('会客厅显示演示模式标记', chatInfo.demo === true)
ok('会客厅显示用户名与建议语', chatInfo.user === '测试住客' && chatInfo.suggestionCount === 3, JSON.stringify(chatInfo))
ok('会客厅打开时仍锁定滚动', chatInfo.overflow === 'hidden')
await page.screenshot({ path: 'shots/chat-04-chat-empty.png' })

// 5. 发一条消息（点击建议语），等待流式回复结束
await page.click('.suggest-chip')
await page.waitForSelector('.msg--assistant', { timeout: 10000 })
// 等待流式结束：出现复制按钮且 .typing / .typing-cursor 消失
await page.waitForFunction(
  () => {
    const msgs = [...document.querySelectorAll('.msg--assistant')]
    const last = msgs.at(-1)
    return last && !last.querySelector('.typing') && !last.querySelector('.typing-cursor') && last.querySelector('.msg-copy')
  },
  { timeout: 30000 },
)
await sleep(500)

const afterSend = await page.evaluate(() => {
  const userMsgs = [...document.querySelectorAll('.msg--user .msg-content')].map((el) => el.textContent.trim())
  const botMsgs = [...document.querySelectorAll('.msg--assistant .msg-content')].map((el) => el.innerText.replace(/\s+/g, ' ').trim())
  const convs = [...document.querySelectorAll('.chat-convs .conv-title')].map((el) => el.textContent.trim())
  return { userMsgs, botMsgs, convs, scrollTop: document.querySelector('.chat-scroll').scrollTop, scrollH: document.querySelector('.chat-scroll').scrollHeight, clientH: document.querySelector('.chat-scroll').clientHeight }
})
ok('用户消息已渲染', afterSend.userMsgs.length === 1 && afterSend.userMsgs[0].length > 0, JSON.stringify(afterSend.userMsgs))
ok('助手给出非空回复', afterSend.botMsgs.length === 1 && afterSend.botMsgs[0].length > 10, afterSend.botMsgs[0]?.slice(0, 60))
ok('侧栏出现一条对话记录', afterSend.convs.length === 1, JSON.stringify(afterSend.convs))
await page.screenshot({ path: 'shots/chat-05-chat-reply.png' })

// 6. 手动输入并 Enter 发送第二条，验证标题与消息数量
await page.type('.composer-input', '第二条：讲讲这个网站')
await page.keyboard.press('Enter')
await page.waitForFunction(() => document.querySelectorAll('.msg').length >= 4, { timeout: 15000 })
await page.waitForFunction(
  () => {
    const msgs = [...document.querySelectorAll('.msg--assistant')]
    const last = msgs.at(-1)
    return last && !last.querySelector('.typing') && !last.querySelector('.typing-cursor') && last.querySelector('.msg-copy')
  },
  { timeout: 30000 },
)
const afterSecond = await page.evaluate(() => ({
  msgCount: document.querySelectorAll('.msg').length,
  inputClear: document.querySelector('.composer-input').value === '',
  convs: document.querySelectorAll('.chat-convs .conv').length,
  convTitle: document.querySelector('.chat-convs .conv-title')?.textContent.trim(),
}))
ok('Enter 发送第二条消息并清空输入框', afterSecond.msgCount === 4 && afterSecond.inputClear, JSON.stringify(afterSecond))
ok('同一对话不重复创建记录', afterSecond.convs === 1, JSON.stringify(afterSecond))

// 7. 新对话 → 空状态；再切回旧对话 → 历史仍在（localStorage 演示实现）
await page.click('.chat-new')
await sleep(500)
const newState = await page.evaluate(() => ({
  empty: !!document.querySelector('.chat-empty-title'),
  convs: document.querySelectorAll('.chat-convs .conv').length,
}))
ok('新对话回到空状态', newState.empty && newState.convs === 1, JSON.stringify(newState))
await page.click('.chat-convs .conv-main')
await sleep(700)
const rewired = await page.evaluate(() => ({
  msgCount: document.querySelectorAll('.msg').length,
}))
ok('切回旧对话能看到历史消息', rewired.msgCount >= 4, JSON.stringify(rewired))

// 8. 关闭会客厅 → 恢复滚动 / 导航显示账号
await page.click('.chat-back')
await sleep(700)
const afterClose = await page.evaluate(() => ({
  hasChat: !!document.querySelector('.chat'),
  overflow: document.documentElement.style.overflow,
  chip: document.querySelector('.nav-account .account-chip')?.innerText.replace(/\s+/g, ' ').trim(),
}))
ok('关闭会客厅后卸载并恢复滚动', !afterClose.hasChat && afterClose.overflow === '', JSON.stringify(afterClose))
ok('导航显示当前用户', /测试住客/.test(afterClose.chip || ''), afterClose.chip)

// 9. 账号菜单 → 退出登录
await page.click('.account-chip')
await waitVisible(page, '.account-menu')
await sleep(350)
await page.screenshot({ path: 'shots/chat-06-account-menu.png' })
await page.evaluate(() => {
  const btn = [...document.querySelectorAll('.account-item')].find((b) => b.textContent.includes('退出登录'))
  btn.click()
})
await sleep(900)
const afterLogout = await page.evaluate(() => ({
  btn: !!document.querySelector('.nav-account .account-btn'),
  chip: !!document.querySelector('.account-chip'),
  token: localStorage.getItem('muhua.auth.token'),
}))
ok('退出登录后回到登录按钮', afterLogout.btn && !afterLogout.chip && !afterLogout.token, JSON.stringify(afterLogout))

// 10. 再次「会客」→ 登录已有账号 → 进入会客厅且历史仍在
await page.evaluate(() => [...document.querySelectorAll('.nav-links .nav-link')].at(-1).click())
await waitVisible(page, '.auth .auth-panel')
await sleep(400)
const email = await page.evaluate(() => {
  const users = JSON.parse(localStorage.getItem('muhua.demo.users') || '[]')
  return Array.isArray(users) ? users[0]?.email : null
})
if (!email) {
  ok('可读取演示用户邮箱（跳过登录复测）', false, 'muhua.demo.users 为空')
} else {
  await typeInto(page, 'input[name=email]', email)
  await typeInto(page, 'input[name=password]', 'muhua12345')
  await page.click('.auth-submit')
  await waitVisible(page, '.chat', 10000)
  await sleep(900)
  const relogin = await page.evaluate(() => ({
    convs: document.querySelectorAll('.chat-convs .conv').length,
    msgCount: document.querySelectorAll('.msg').length,
    user: document.querySelector('.chat-user-name')?.textContent.trim(),
  }))
  ok('登录后进入会客厅并恢复历史', relogin.convs === 1 && relogin.msgCount >= 4 && relogin.user === '测试住客', JSON.stringify(relogin))
  await page.screenshot({ path: 'shots/chat-07-chat-relogin.png' })
}
await page.close()

/* ------------------------------------------------------------------- mobile */

const mobile = await browser.newPage()
wire(mobile, 'mobile')
await mobile.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
await mobile.goto(BASE, { waitUntil: 'networkidle0', timeout: 30000 })
// 同一浏览器的 localStorage 是共享的：清掉桌面上留下的 token，模拟未登录的新访客
await mobile.evaluate(() => localStorage.removeItem('muhua.auth.token'))
await mobile.reload({ waitUntil: 'networkidle0', timeout: 30000 })
await sleep(1200)
await mobile.click('.menu-btn')
await waitVisible(mobile, '#mobile-menu')
await sleep(500)
const menuInfo = await mobile.evaluate(() => ({
  links: [...document.querySelectorAll('#mobile-menu .menu-link')].map((el) => el.innerText.replace(/\s+/g, ' ').trim()),
  auth: document.querySelector('#mobile-menu .menu-auth')?.innerText.replace(/\s+/g, ' ').trim(),
  overflow: document.documentElement.style.overflow,
}))
ok('移动端菜单含 5 项并显示登录入口', menuInfo.links.length === 5 && /登录/.test(menuInfo.auth || ''), JSON.stringify(menuInfo))
ok('移动端菜单锁定滚动', menuInfo.overflow === 'hidden')
await mobile.screenshot({ path: 'shots/chat-08-mobile-menu.png' })

await mobile.click('#mobile-menu .menu-auth')
await waitVisible(mobile, '.auth .auth-panel')
await sleep(600)
const mobileAuth = await mobile.evaluate(() => {
  const panel = document.querySelector('.auth-panel').getBoundingClientRect()
  return {
    menuGone: !document.querySelector('#mobile-menu'),
    panelInside: panel.left >= -1 && panel.right <= window.innerWidth + 1 && panel.top >= -1 && panel.bottom <= window.innerHeight + 1,
    overflow: document.documentElement.style.overflow,
  }
})
ok('从移动菜单打开登录框（菜单已关闭）', mobileAuth.menuGone && mobileAuth.overflow === 'hidden', JSON.stringify(mobileAuth))
ok('移动端登录框未超出视口', mobileAuth.panelInside, JSON.stringify(mobileAuth))
await mobile.screenshot({ path: 'shots/chat-09-mobile-auth.png' })

// 移动端登录并进入会客厅
await mobile.type('input[name=email]', email || '')
await mobile.type('input[name=password]', 'muhua12345')
await mobile.click('.auth-submit')
await sleep(1200)
const loggedIn = await mobile.evaluate(() => !!document.querySelector('.nav-account .account-chip'))
ok('移动端登录成功', loggedIn)

await mobile.click('.menu-btn')
await waitVisible(mobile, '#mobile-menu')
await sleep(500)
const mobileAccount = await mobile.evaluate(() => ({
  actions: [...document.querySelectorAll('#mobile-menu .menu-user-actions button')].map((b) => b.textContent.trim()),
  name: document.querySelector('#mobile-menu .menu-user-name')?.textContent.trim(),
}))
ok('移动菜单显示账号与操作', mobileAccount.name === '测试住客' && mobileAccount.actions.includes('进入会客厅'), JSON.stringify(mobileAccount))
await mobile.screenshot({ path: 'shots/chat-10-mobile-menu-user.png' })

await mobile.evaluate(() => {
  const btn = [...document.querySelectorAll('#mobile-menu .menu-user-actions button')].find((b) => b.textContent.includes('进入会客厅'))
  btn.click()
})
await waitVisible(mobile, '.chat')
await sleep(900)
const mobileChat = await mobile.evaluate(() => {
  const bar = document.querySelector('.chat-bar').getBoundingClientRect()
  const composer = document.querySelector('.chat-composer').getBoundingClientRect()
  return {
    historyBtnVisible: getComputedStyle(document.querySelector('.chat-history')).display !== 'none',
    barInside: bar.right <= window.innerWidth + 1,
    composerInside: composer.right <= window.innerWidth + 1 && composer.left >= -1,
    sideOffscreen: document.querySelector('.chat-side').getBoundingClientRect().right <= 1,
    scrollW: document.documentElement.scrollWidth,
  }
})
ok('移动端会客厅布局正常且侧栏收起', mobileChat.historyBtnVisible && mobileChat.barInside && mobileChat.composerInside && mobileChat.sideOffscreen, JSON.stringify(mobileChat))
await mobile.screenshot({ path: 'shots/chat-11-mobile-chat.png' })

await mobile.click('.chat-history')
await sleep(700)
const drawerOpen = await mobile.evaluate(() => document.querySelector('.chat-side').classList.contains('is-open'))
ok('移动端抽屉可展开', drawerOpen)
await mobile.screenshot({ path: 'shots/chat-12-mobile-drawer.png' })
await mobile.click('.chat-scrim')
await sleep(500)

await mobile.close()

/* ------------------------------------------------------------------ summary */

await browser.close()

ok('浏览器控制台无意外报错', consoleErrors.length === 0, consoleErrors.join(' | '))

const failed = results.filter((r) => !r.pass)
console.log(`\n${results.length - failed.length}/${results.length} passed`)
if (failed.length) {
  console.log('FAILED:')
  for (const f of failed) console.log(' -', f.name, f.detail)
  process.exitCode = 1
}
