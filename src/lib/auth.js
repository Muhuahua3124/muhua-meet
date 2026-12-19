// 登录态：全局唯一的一份响应式状态
import { reactive } from 'vue'
import { api, getToken, setToken } from './api'

export const auth = reactive({
  user: null,
  ready: false,
})

let pendingInit = null

/** 页面启动时调用一次：有 token 就向 /api/auth/me 确认是谁 */
export function initAuth() {
  if (pendingInit) return pendingInit
  pendingInit = (async () => {
    if (!getToken()) {
      auth.ready = true
      return null
    }
    try {
      const { user } = await api.me()
      auth.user = user
    } catch {
      setToken('')
      auth.user = null
    } finally {
      auth.ready = true
    }
    return auth.user
  })()
  return pendingInit
}

export async function signIn(payload) {
  const { token, user } = await api.login(payload)
  setToken(token)
  auth.user = user
  auth.ready = true
  return user
}

export async function signUp(payload) {
  const { token, user } = await api.register(payload)
  setToken(token)
  auth.user = user
  auth.ready = true
  return user
}

export async function signOut() {
  try {
    await api.logout()
  } catch {
    /* 后端不可达也照样清掉本地登录态 */
  }
  setToken('')
  auth.user = null
}
