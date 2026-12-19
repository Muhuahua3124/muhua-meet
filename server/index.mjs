// 木花会客屋 · 后端 API 骨架
// 只用 Node 内置模块，零依赖，方便以后按需替换成 Fastify/Express/FastAPI。
//
// 运行：node server/index.mjs
// 环境变量：
//   API_PORT        监听端口，默认 8787
//   API_HOST        默认 127.0.0.1（只给本机 Nginx 反代，不要直接暴露公网）
//   API_DATA_FILE   数据文件，默认 server/data/messages.json
//   ADMIN_TOKEN     删除留言用的 Bearer token，不设则删除接口始终 403
//   TRUST_PROXY     设为 1 时从 X-Forwarded-For 取真实 IP（Nginx 反代后必须开）
//
// 生产环境由 Nginx 把 /api/ 反代到这里，前后端同域，因此不需要 CORS。

import { createServer } from 'node:http'
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomUUID, timingSafeEqual } from 'node:crypto'

const here = dirname(fileURLToPath(import.meta.url))

const PORT = Number(process.env.API_PORT ?? 8787)
const HOST = process.env.API_HOST ?? '127.0.0.1'
const DATA_FILE = process.env.API_DATA_FILE ?? join(here, 'data', 'messages.json')
const ADMIN_TOKEN = process.env.ADMIN_TOKEN ?? ''
const TRUST_PROXY = process.env.TRUST_PROXY === '1'

const MAX_BODY_BYTES = 8 * 1024
const MAX_MESSAGES = 5000
const POST_COOLDOWN_MS = 15_000
const LIMITS = { name: 24, text: 500, email: 120 }

// ---------------------------------------------------------------- 存储

const db = { messages: [] }

async function load() {
  try {
    const raw = await readFile(DATA_FILE, 'utf8')
    const parsed = JSON.parse(raw)
    db.messages = Array.isArray(parsed) ? parsed : []
  } catch (err) {
    if (err.code !== 'ENOENT') throw err
    db.messages = []
  }
}

// 所有写入串行化，且先写临时文件再 rename，避免断电/并发写出半个 JSON
let writeChain = Promise.resolve()
function persist() {
  const snapshot = JSON.stringify(db.messages, null, 2)
  writeChain = writeChain
    .then(async () => {
      await mkdir(dirname(DATA_FILE), { recursive: true })
      const tmp = `${DATA_FILE}.${process.pid}.tmp`
      await writeFile(tmp, snapshot, 'utf8')
      await rename(tmp, DATA_FILE)
    })
    .catch((err) => console.error('[api] 写入失败', err))
  return writeChain
}

// ---------------------------------------------------------------- 工具

function sendJson(res, status, body) {
  const payload = JSON.stringify(body)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(payload),
    'cache-control': 'no-store',
  })
  res.end(payload)
}

async function readJsonBody(req) {
  let size = 0
  const chunks = []
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) throw httpError(413, '内容太长了')
    chunks.push(chunk)
  }
  if (chunks.length === 0) return {}
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw httpError(400, '请求体不是合法 JSON')
  }
}

function httpError(status, message) {
  const err = new Error(message)
  err.status = status
  return err
}

function clientIp(req) {
  if (TRUST_PROXY) {
    const forwarded = req.headers['x-forwarded-for']
    if (typeof forwarded === 'string' && forwarded.length > 0) {
      return forwarded.split(',')[0].trim()
    }
  }
  return req.socket.remoteAddress ?? 'unknown'
}

// 控制字符（\\n \\t 之外）一律去掉，避免把终端转义序列塞进页面
function clean(value, max) {
  if (typeof value !== 'string') return ''
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n?/g, '\n')
    .trim()
    .slice(0, max)
}

function authorized(req) {
  if (ADMIN_TOKEN.length === 0) return false
  const header = req.headers.authorization ?? ''
  if (!header.startsWith('Bearer ')) return false
  const token = Buffer.from(header.slice(7))
  const expected = Buffer.from(ADMIN_TOKEN)
  return token.length === expected.length && timingSafeEqual(token, expected)
}

const lastPostAt = new Map()

// ---------------------------------------------------------------- 路由

async function route(req, res) {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`)
  const path = url.pathname

  if (req.method === 'GET' && path === '/api/health') {
    return { status: 200, body: { ok: true, uptime: Math.round(process.uptime()), messages: db.messages.length } }
  }

  if (req.method === 'GET' && path === '/api/messages') {
    const limit = Math.min(Math.max(Number(url.searchParams.get('limit') ?? 30) || 30, 1), 100)
    const items = db.messages.slice(-limit).reverse()
    return { status: 200, body: { items, total: db.messages.length } }
  }

  if (req.method === 'POST' && path === '/api/messages') {
    const ip = clientIp(req)
    const now = Date.now()
    const last = lastPostAt.get(ip) ?? 0
    if (now - last < POST_COOLDOWN_MS) {
      const wait = Math.ceil((POST_COOLDOWN_MS - (now - last)) / 1000)
      throw httpError(429, `发得太快了，${wait} 秒后再试`)
    }

    const payload = await readJsonBody(req)
    const name = clean(payload.name, LIMITS.name) || '一位路过的朋友'
    const text = clean(payload.text, LIMITS.text)

    if (text.length < 2) throw httpError(400, '至少写两个字吧')
    if (db.messages.length >= MAX_MESSAGES) throw httpError(507, '留言板满了')

    const message = { id: randomUUID(), name, text, createdAt: new Date().toISOString() }
    db.messages.push(message)
    lastPostAt.set(ip, now)
    if (lastPostAt.size > 2000) {
      for (const [key, at] of lastPostAt) {
        if (now - at > POST_COOLDOWN_MS * 4) lastPostAt.delete(key)
      }
    }
    await persist()
    return { status: 201, body: message }
  }

  if (req.method === 'DELETE' && path.startsWith('/api/messages/')) {
    if (!authorized(req)) throw httpError(403, '没有权限')
    const id = decodeURIComponent(path.slice('/api/messages/'.length))
    const index = db.messages.findIndex((item) => item.id === id)
    if (index === -1) throw httpError(404, '没有这条留言')
    db.messages.splice(index, 1)
    await persist()
    return { status: 200, body: { ok: true } }
  }

  return { status: 404, body: { error: '接口不存在' } }
}

// ---------------------------------------------------------------- 启动

const server = createServer(async (req, res) => {
  const startedAt = Date.now()
  let status = 500
  try {
    const result = await route(req, res)
    status = result.status
    sendJson(res, result.status, result.body)
  } catch (err) {
    status = err.status ?? 500
    if (status >= 500) console.error('[api]', err)
    if (!res.headersSent) sendJson(res, status, { error: status >= 500 ? '服务器开小差了' : err.message })
  } finally {
    console.log(`${req.method} ${req.url} ${status} ${Date.now() - startedAt}ms`)
  }
})

server.headersTimeout = 15_000
server.requestTimeout = 20_000

await load()
server.listen(PORT, HOST, () => {
  console.log(`[api] listening on http://${HOST}:${PORT}  data=${DATA_FILE}`)
})

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    console.log(`[api] ${signal} 收到，等待进行中的请求结束`)
    server.close(() => process.exit(0))
    setTimeout(() => process.exit(0), 5000).unref()
  })
}
