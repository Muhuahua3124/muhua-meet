// 弹窗 / 会客厅的界面状态，以及滚动锁
import { reactive } from 'vue'
import { auth } from './auth'

export const ui = reactive({
  authOpen: false,
  authMode: 'login',
  /** 登录成功后要做的事：'chat' 表示继续打开会客厅 */
  afterAuth: null,
  chatOpen: false,
})

export function openAuth(mode = 'login', after = null) {
  ui.authMode = mode === 'register' ? 'register' : 'login'
  ui.afterAuth = after
  ui.authOpen = true
}

export function closeAuth() {
  ui.authOpen = false
  ui.afterAuth = null
}

export function openChat() {
  if (!auth.user) {
    openAuth('login', 'chat')
    return
  }
  ui.chatOpen = true
}

export function closeChat() {
  ui.chatOpen = false
}

/** 登录成功后由 AuthDialog 调用，接着执行 afterAuth */
export function finishAuth() {
  const next = ui.afterAuth
  ui.authOpen = false
  ui.afterAuth = null
  if (next === 'chat') ui.chatOpen = true
}

// ---------------------------------------------------------------- 滚动锁

let lenisRef = null
let locks = 0

export function registerLenis(ref) {
  lenisRef = ref
}

export function lockScroll() {
  locks += 1
  if (locks !== 1) return
  if (typeof document !== 'undefined') document.documentElement.style.overflow = 'hidden'
  lenisRef?.value?.stop?.()
}

export function unlockScroll() {
  locks = Math.max(0, locks - 1)
  if (locks !== 0) return
  if (typeof document !== 'undefined') document.documentElement.style.overflow = ''
  lenisRef?.value?.start?.()
}

export function isScrollLocked() {
  return locks > 0
}
