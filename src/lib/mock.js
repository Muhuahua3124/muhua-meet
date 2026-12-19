// 本地演示实现：后端未启动时由 api.js 自动接管。
// 数据存在 localStorage（键名以 muhua.demo. 开头），后端接好之后这个文件不再被触发。
// 这里出现的回复只是占位文案，不代表真实的个人 Agent。

const USERS_KEY = 'muhua.demo.users'
const CHATS_KEY = 'muhua.demo.chats'

const memory = new Map()

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (raw) return JSON.parse(raw)
  } catch {
    /* ignore */
  }
  return memory.has(key) ? memory.get(key) : fallback
}

function write(key, value) {
  memory.set(key, value)
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* ignore */
  }
}

function fail(status, message) {
  const err = new Error(message)
  err.status = status
  throw err
}

function uid() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID()
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

const wait = (ms, signal) =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException('Aborted', 'AbortError'))
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    const onAbort = () => {
      clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })

async function hashPassword(password, salt) {
  const input = `${salt}:${password}`
  if (globalThis.crypto?.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input))
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
  }
  let h = 5381
  for (let i = 0; i < input.length; i++) h = ((h << 5) + h + input.charCodeAt(i)) | 0
  return (h >>> 0).toString(16)
}

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt }
}

function findUser(token) {
  const parts = typeof token === 'string' ? token.split('.') : []
  if (parts[0] !== 'demo' || parts.length < 3) fail(401, '登录已过期，请重新登录')
  const users = read(USERS_KEY, [])
  const user = users.find((item) => item.id === parts[1])
  if (!user) fail(401, '登录已过期，请重新登录')
  return user
}

function issueToken(user) {
  return `demo.${user.id}.${uid()}`
}

function normalizeEmail(email) {
  return String(email ?? '').trim().toLowerCase()
}

function allChats() {
  const chats = read(CHATS_KEY, {})
  return chats && typeof chats === 'object' ? chats : {}
}

function saveChats(chats) {
  write(CHATS_KEY, chats)
}

function chatsOf(userId) {
  const chats = allChats()
  return Array.isArray(chats[userId]) ? chats[userId] : []
}

function saveChatsOf(userId, list) {
  const chats = allChats()
  chats[userId] = list
  saveChats(chats)
}

function summary(conversation) {
  return {
    id: conversation.id,
    title: conversation.title,
    createdAt: conversation.createdAt,
    updatedAt: conversation.updatedAt,
  }
}

// ---------------------------------------------------------------- 账号

export async function register({ name, email, password } = {}) {
  await wait(420)
  const cleanName = String(name ?? '').trim().slice(0, 24)
  const mail = normalizeEmail(email)
  const pwd = String(password ?? '')

  if (cleanName.length < 2) fail(400, '昵称至少两个字')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) fail(400, '邮箱格式好像不太对')
  if (pwd.length < 8) fail(400, '密码至少 8 位')

  const users = read(USERS_KEY, [])
  if (users.some((user) => user.email === mail)) fail(409, '这个邮箱已经注册过了')

  const salt = uid()
  const user = {
    id: uid(),
    name: cleanName,
    email: mail,
    salt,
    hash: await hashPassword(pwd, salt),
    createdAt: new Date().toISOString(),
  }
  users.push(user)
  write(USERS_KEY, users)
  return { token: issueToken(user), user: publicUser(user) }
}

export async function login({ email, password } = {}) {
  await wait(360)
  const mail = normalizeEmail(email)
  const pwd = String(password ?? '')
  if (!mail || !pwd) fail(400, '把邮箱和密码都填上吧')

  const users = read(USERS_KEY, [])
  const user = users.find((item) => item.email === mail)
  if (!user) fail(401, '邮箱或密码不对')
  const hash = await hashPassword(pwd, user.salt)
  if (hash !== user.hash) fail(401, '邮箱或密码不对')
  return { token: issueToken(user), user: publicUser(user) }
}

export async function logout() {
  return { ok: true }
}

export async function me(token) {
  const user = findUser(token)
  return { user: publicUser(user) }
}

// ---------------------------------------------------------------- 会话

export async function listConversations(token) {
  const user = findUser(token)
  const items = chatsOf(user.id)
    .slice()
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
    .map(summary)
  return { items }
}

export async function createConversation(token) {
  const user = findUser(token)
  const now = new Date().toISOString()
  const conversation = {
    id: uid(),
    title: '',
    createdAt: now,
    updatedAt: now,
    messages: [],
  }
  const list = chatsOf(user.id)
  list.push(conversation)
  saveChatsOf(user.id, list)
  return summary(conversation)
}

export async function listMessages(token, conversationId) {
  const user = findUser(token)
  const conversation = chatsOf(user.id).find((item) => item.id === conversationId)
  if (!conversation) fail(404, '这段对话不在了')
  return { items: conversation.messages }
}

export async function deleteConversation(token, conversationId) {
  const user = findUser(token)
  const list = chatsOf(user.id)
  const next = list.filter((item) => item.id !== conversationId)
  if (next.length === list.length) fail(404, '这段对话不在了')
  saveChatsOf(user.id, next)
  return { ok: true }
}

// ---------------------------------------------------------------- 回复（占位）

const REPLIES = [
  {
    match: /(你好|您好|嗨|哈喽|hi|hello|在吗)/i,
    text: '你好呀，我是木花的 Agent。\n\n她让我替她守着这间会客屋。你可以问我她正在做的事、这个网站，或者只是说说今天的心情。\n\n想从哪儿开始？',
  },
  {
    match: /(你是谁|介绍|木花是谁|关于你|本人)/,
    text: '我是木花的个人 Agent，住在这个网站里。\n\n木花是一个在代码与星光之间做东西的人，最近在做 **Agent、机器人和物联网**。她偶尔也画画、听歌、浪费时间。\n\n我不是她本人，只是替她记着一些事、说一些话。',
  },
  {
    match: /(网站|前端|这个页面|页面|审美|设计)/,
    text: '这间会客屋是用 **Vue 3 + GSAP + Lenis** 搭的。\n\n- 首页的星光是 canvas 实时画出来的\n- 滚动带着一点惯性\n- 配色只有三种光：金的、薄荷的、紫的\n\n她喜欢让东西安静一点，所以留了很多空白。',
  },
  {
    match: /(画|艺术|推荐|审美|喜欢什么)/,
    text: '她常提起的几幅画：\n\n- 格高的《罗纳河上的星夜》\n- 格高的《盛开的杏花》\n- 莫奈的《日出·印象》\n\n她说看画的时候不用懂，站一会儿就好。',
  },
  {
    match: /(技术|agent|机器人|物联网|代码|工作|在忙|最近)/i,
    text: '她最近的三条线：\n\n1. **Agent** —— 让模型能真正替人做事\n2. **机器人** —— 把代码落到会动的东西上\n3. **物联网** —— 让屋子里的物件彼此说话\n\n“做一个温柔的技术人”，大概就是她给自己的作业。',
  },
  {
    match: /(谢谢|感谢|晚安|再见|拜拜)/,
    text: '不客气呀。\n\n如果还想坐一会儿，随时推门进来。晚安，或者早安——看你那边的天色。',
  },
]

function excerpt(text, max = 28) {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length > max ? `${flat.slice(0, max)}…` : flat
}

function buildReply(text) {
  const hit = REPLIES.find((item) => item.match.test(text))
  if (hit) return hit.text
  return `我听见了，你说的是「${excerpt(text)}」。\n\n木花大概会这样回你：先别急着找答案，把问题放在桌上，看它一会儿。\n\n（当前是本地演示模式，接上后端后这里会是真实的 Agent 回复。）`
}

function chunkReply(reply) {
  const chunks = []
  let index = 0
  while (index < reply.length) {
    const size = 2 + Math.floor(Math.random() * 4)
    chunks.push(reply.slice(index, index + size))
    index += size
  }
  return chunks
}

export async function streamMessage(token, conversationId, content, { onDelta, signal } = {}) {
  const user = findUser(token)
  const list = chatsOf(user.id)
  const conversation = list.find((item) => item.id === conversationId)
  if (!conversation) fail(404, '这段对话不在了')

  const now = new Date().toISOString()
  conversation.messages.push({
    id: uid(),
    role: 'user',
    content,
    createdAt: now,
  })
  if (!conversation.title) conversation.title = excerpt(content, 18)
  conversation.updatedAt = now
  saveChatsOf(user.id, list)

  const reply = buildReply(content)
  await wait(520 + Math.random() * 480, signal)

  for (const chunk of chunkReply(reply)) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
    onDelta?.(chunk)
    await wait(12 + Math.random() * 22, signal)
  }

  const message = {
    id: uid(),
    role: 'assistant',
    content: reply,
    createdAt: new Date().toISOString(),
  }
  conversation.messages.push(message)
  conversation.updatedAt = message.createdAt
  saveChatsOf(user.id, list)
  return message
}
