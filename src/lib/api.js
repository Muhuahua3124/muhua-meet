// 前端 API 客户端
//
// 所有请求都走同域 /api（开发时由 Vite 代理到 127.0.0.1:8787，生产由 Nginx 反代），
// 接口约定见 README「后端接口约定」。
//
// 后端还没启动时（网络错误 / 代理 5xx / 静态托管返回 HTML），会自动切到
// src/lib/mock.js 的本地演示实现，并在界面上标出「演示模式」。
// 后端接好以后，这一段不需要改。

import { reactive } from 'vue'
import * as mock from './mock'

const TOKEN_KEY = 'muhua.auth.token'

export const backend = reactive({ demo: false })

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

let token = ''

export function getToken() {
  return token
}

export function setToken(next) {
  token = typeof next === 'string' ? next : ''
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* 隐私模式下 localStorage 可能不可用，忽略 */
  }
}

try {
  token = localStorage.getItem(TOKEN_KEY) || ''
} catch {
  token = ''
}

// 用来区分「后端没开」和「后端明确报错」
const OFFLINE = Symbol('offline')

async function realFetch(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { accept: 'application/json' }
  if (body !== undefined) headers['content-type'] = 'application/json'
  if (auth && token) headers.authorization = `Bearer ${token}`

  let res
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    return OFFLINE
  }

  const type = res.headers.get('content-type') || ''

  if (!type.includes('application/json')) {
    // 代理连不上后端（Vite 返回空 500）、或者静态托管把 /api 当成 404 页面
    if (res.status === 404 || res.status >= 500) return OFFLINE
    throw new ApiError('服务器返回了无法识别的内容', res.status)
  }

  const data = await res.json().catch(() => null)
  if (!res.ok) {
    throw new ApiError(data?.error || data?.message || `请求失败（${res.status}）`, res.status)
  }
  return data
}

async function call(path, opts, demo) {
  if (backend.demo) return demo()
  const result = await realFetch(path, opts)
  if (result !== OFFLINE) return result
  backend.demo = true
  return demo()
}

// ---------------------------------------------------------------- 流式对话

async function consumeSse(res, onDelta, signal) {
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let full = ''
  let final = null

  const handleBlock = (block) => {
    const data = block
      .split(/\r?\n/)
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice(5).replace(/^ /, ''))
      .join('\n')
      .trim()
    if (!data || data === '[DONE]') return

    let payload
    try {
      payload = JSON.parse(data)
    } catch {
      payload = { type: 'delta', text: data }
    }

    if (payload.type === 'error') {
      throw new ApiError(payload.message || payload.error || 'Agent 出错了', 500)
    }
    if (payload.type === 'done') {
      final = payload.message ?? payload
      return
    }

    let text = ''
    if (payload.type === 'delta') text = payload.text ?? payload.delta ?? ''
    else if (payload.type === 'message') text = payload.message?.content ?? ''
    else text = payload.text ?? payload.content ?? ''

    if (text) {
      full += text
      onDelta?.(text)
    }
  }

  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      let index
      while ((index = buffer.search(/\r?\n\r?\n/)) !== -1) {
        const block = buffer.slice(0, index)
        buffer = buffer.slice(index).replace(/^\r?\n\r?\n/, '')
        handleBlock(block)
      }
    }
    buffer += decoder.decode()
    if (buffer.trim()) handleBlock(buffer)
  } finally {
    try {
      reader.releaseLock()
    } catch {
      /* 已经释放 */
    }
  }

  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')

  return {
    id: final?.id ?? `local-${Date.now()}`,
    role: 'assistant',
    content: full || final?.content || '',
    createdAt: final?.createdAt ?? new Date().toISOString(),
  }
}

async function streamMessage(conversationId, content, { onDelta, signal } = {}) {
  const demo = () => mock.streamMessage(token, conversationId, content, { onDelta, signal })

  if (backend.demo) return demo()

  let res
  try {
    res = await fetch(`/api/chat/conversations/${encodeURIComponent(conversationId)}/messages`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'text/event-stream, application/json',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ content }),
      signal,
    })
  } catch (err) {
    if (err?.name === 'AbortError') throw err
    backend.demo = true
    return demo()
  }

  const type = res.headers.get('content-type') || ''

  if (!res.ok) {
    if (!type.includes('application/json') && (res.status === 404 || res.status >= 500)) {
      backend.demo = true
      return demo()
    }
    let message = `请求失败（${res.status}）`
    if (type.includes('application/json')) {
      const data = await res.json().catch(() => null)
      message = data?.error || data?.message || message
    }
    throw new ApiError(message, res.status)
  }

  if (type.includes('text/event-stream')) return consumeSse(res, onDelta, signal)

  if (type.includes('application/json')) {
    const data = await res.json().catch(() => null)
    const message = data?.message ?? data
    const text = message?.content ?? data?.reply ?? data?.content ?? ''
    if (text) onDelta?.(text)
    return {
      id: message?.id ?? `local-${Date.now()}`,
      role: 'assistant',
      content: text,
      createdAt: message?.createdAt ?? new Date().toISOString(),
    }
  }

  // 普通文本流（text/plain），也当作增量处理
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let full = ''
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      const text = decoder.decode(value, { stream: true })
      if (text) {
        full += text
        onDelta?.(text)
      }
    }
  } finally {
    reader.releaseLock()
  }
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
  return {
    id: `local-${Date.now()}`,
    role: 'assistant',
    content: full,
    createdAt: new Date().toISOString(),
  }
}

// ---------------------------------------------------------------- 对外接口

export const api = {
  register: (payload) =>
    call('/auth/register', { method: 'POST', body: payload, auth: false }, () =>
      mock.register(payload),
    ),

  login: (payload) =>
    call('/auth/login', { method: 'POST', body: payload, auth: false }, () => mock.login(payload)),

  logout: () => call('/auth/logout', { method: 'POST' }, () => mock.logout(token)),

  me: () => call('/auth/me', {}, () => mock.me(token)),

  listConversations: () =>
    call('/chat/conversations', {}, () => mock.listConversations(token)),

  createConversation: () =>
    call('/chat/conversations', { method: 'POST' }, () => mock.createConversation(token)),

  listMessages: (id) =>
    call(
      `/chat/conversations/${encodeURIComponent(id)}/messages`,
      {},
      () => mock.listMessages(token, id),
    ),

  deleteConversation: (id) =>
    call(
      `/chat/conversations/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      () => mock.deleteConversation(token, id),
    ),

  streamMessage,
}
