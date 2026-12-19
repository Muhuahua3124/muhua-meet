<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import MessageBody from './MessageBody.vue'
import { api, backend } from '../lib/api.js'
import { auth } from '../lib/auth.js'
import { closeChat, lockScroll, unlockScroll } from '../lib/ui.js'

const suggestions = [
  '她最近在忙什么？',
  '这间会客屋是怎么搭起来的？',
  '给我讲一个关于星星的故事',
]

const conversations = ref([])
const activeId = ref('')
const messages = ref([])
const input = ref('')
const streaming = ref(false)
const loadingList = ref(false)
const loadingMessages = ref(false)
const listError = ref('')
const error = ref('')
const sidebarOpen = ref(false)
const confirmingId = ref('')
const copiedId = ref('')
const scroller = ref(null)
const textarea = ref(null)
const root = ref(null)

let stick = true
let confirmTimer = null
let copyTimer = null
let abortController = null
let opened = false

const userInitial = computed(() => (auth.user?.name || '我').trim().slice(0, 1).toUpperCase())
const canSend = computed(() => !!input.value.trim() && !streaming.value && !loadingMessages.value)
const showEmpty = computed(() => !messages.value.length && !loadingMessages.value)
const isMobile = () => window.matchMedia('(max-width: 860px)').matches

/* ---------------- lifecycle ---------------- */

onMounted(async () => {
  lockScroll()
  document.addEventListener('keydown', onKeydown)
  await bootstrap()
})

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
  unlockScroll()
  stopStreaming()
  clearTimeout(confirmTimer)
  clearTimeout(copyTimer)
})

watch(
  () => auth.user,
  (user) => {
    if (!user) closeChat()
  },
)

/* ---------------- data ---------------- */

async function bootstrap() {
  await refreshConversations()
  if (!opened) {
    opened = true
    if (activeId.value) {
      await loadMessages(activeId.value)
    } else if (conversations.value.length) {
      await openConversation(conversations.value[0].id)
    }
  }
  focusComposer()
}

async function refreshConversations() {
  loadingList.value = true
  listError.value = ''
  try {
    const { items } = await api.listConversations()
    conversations.value = Array.isArray(items) ? items : []
    if (activeId.value && !conversations.value.some((c) => c.id === activeId.value)) {
      activeId.value = ''
      messages.value = []
    }
  } catch (err) {
    listError.value = err?.message || '对话列表没加载出来'
  } finally {
    loadingList.value = false
  }
}

async function loadMessages(id) {
  loadingMessages.value = true
  error.value = ''
  try {
    const { items } = await api.listMessages(id)
    messages.value = Array.isArray(items) ? items : []
    await nextTick()
    scrollToBottom(true)
  } catch (err) {
    error.value = err?.message || '这段对话没加载出来'
  } finally {
    loadingMessages.value = false
  }
}

async function openConversation(id) {
  if (streaming.value) stopStreaming()
  if (activeId.value === id && messages.value.length) {
    sidebarOpen.value = false
    return
  }
  activeId.value = id
  sidebarOpen.value = false
  messages.value = []
  await loadMessages(id)
}

function newChat() {
  if (streaming.value) stopStreaming()
  activeId.value = ''
  messages.value = []
  error.value = ''
  listError.value = ''
  input.value = ''
  sidebarOpen.value = false
  nextTick(() => {
    focusComposer()
    resizeTextarea()
  })
}

function askDelete(conversation) {
  if (confirmingId.value === conversation.id) {
    deleteConversation(conversation)
    return
  }
  confirmingId.value = conversation.id
  clearTimeout(confirmTimer)
  confirmTimer = setTimeout(() => {
    confirmingId.value = ''
  }, 2800)
}

async function deleteConversation(conversation) {
  confirmingId.value = ''
  clearTimeout(confirmTimer)
  try {
    await api.deleteConversation(conversation.id)
    conversations.value = conversations.value.filter((c) => c.id !== conversation.id)
    if (activeId.value === conversation.id) {
      activeId.value = ''
      messages.value = []
      if (streaming.value) stopStreaming()
    }
  } catch (err) {
    error.value = err?.message || '删除失败，再试一次'
  }
}

/* ---------------- messaging ---------------- */

function onComposerKeydown(event) {
  if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return
  event.preventDefault()
  send()
}

async function send(text) {
  const content = (text ?? input.value).trim()
  if (!content || streaming.value || loadingMessages.value) return

  error.value = ''
  input.value = ''
  resizeTextarea()

  const userMessage = reactive({
    id: `local-user-${Date.now()}`,
    role: 'user',
    content,
    createdAt: new Date().toISOString(),
  })
  messages.value.push(userMessage)
  stick = true
  await nextTick()
  scrollToBottom(true)

  streaming.value = true
  abortController = new AbortController()

  let conversationId = activeId.value
  let assistant = null

  try {
    if (!conversationId) {
      const created = await api.createConversation()
      conversationId = created.id
      activeId.value = conversationId
      conversations.value.unshift({
        id: created.id,
        title: created.title || '新的对话',
        createdAt: created.createdAt || new Date().toISOString(),
        updatedAt: created.updatedAt || new Date().toISOString(),
      })
    }

    assistant = reactive({
      id: `local-assistant-${Date.now()}`,
      role: 'assistant',
      content: '',
      createdAt: new Date().toISOString(),
      pending: true,
    })
    messages.value.push(assistant)
    await nextTick()
    scrollToBottom(true)

    await api.streamMessage(
      conversationId,
      content,
      {
        onDelta(delta) {
          assistant.content += delta
          scrollToBottom()
        },
        signal: abortController.signal,
      },
    )

    assistant.pending = false
    const index = conversations.value.findIndex((c) => c.id === conversationId)
    if (index >= 0) {
      const current = conversations.value[index]
      const title = current.title && current.title !== '新的对话' ? current.title : titleFrom(content)
      const updated = { ...current, title, updatedAt: new Date().toISOString() }
      conversations.value.splice(index, 1)
      conversations.value.unshift(updated)
    }
  } catch (err) {
    if (err?.name === 'AbortError') {
      if (assistant) assistant.pending = false
    } else {
      if (assistant) assistant.pending = false
      error.value = err?.message || '消息没发出去，稍后再试'
    }
  } finally {
    streaming.value = false
    abortController = null
    await nextTick()
    scrollToBottom()
    focusComposer()
  }
}

function stopStreaming() {
  if (abortController) abortController.abort()
  abortController = null
}

function titleFrom(content) {
  const line = content.split('\n')[0].trim()
  return line.length > 18 ? `${line.slice(0, 18)}…` : line
}

async function copy(message) {
  try {
    await navigator.clipboard.writeText(message.content)
    copiedId.value = message.id
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      copiedId.value = ''
    }, 1600)
  } catch {
    error.value = '复制没成功，可以手动选中文字'
  }
}

/* ---------------- view helpers ---------------- */

function onScroll() {
  const el = scroller.value
  if (!el) return
  stick = el.scrollHeight - el.scrollTop - el.clientHeight < 80
}

function scrollToBottom(force = false) {
  const el = scroller.value
  if (!el) return
  if (!force && !stick) return
  el.scrollTop = el.scrollHeight
}

function resizeTextarea() {
  const el = textarea.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${Math.min(el.scrollHeight, 168)}px`
}

function focusComposer() {
  if (!textarea.value || isMobile()) return
  textarea.value.focus({ preventScroll: true })
}

function onKeydown(event) {
  if (event.key === 'Escape') {
    if (sidebarOpen.value) {
      sidebarOpen.value = false
      return
    }
    event.preventDefault()
    closeChat()
    return
  }
  if (event.key !== 'Tab') return
  const focusable = focusableIn(root.value)
  if (!focusable.length) return
  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

function focusableIn(container) {
  if (!container) return []
  const selector =
    'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
  return [...container.querySelectorAll(selector)].filter((el) => el.offsetParent !== null)
}

function relativeTime(iso) {
  if (!iso) return ''
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return ''
  const diff = Math.max(0, Date.now() - then)
  if (diff < 60_000) return '刚刚'
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} 分钟前`
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} 小时前`
  return new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric' }).format(then)
}

function timeLabel(iso) {
  if (!iso) return ''
  const time = new Date(iso)
  if (Number.isNaN(time.getTime())) return ''
  return new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false }).format(time)
}
</script>

<template>
  <Teleport to="body">
    <section ref="root" class="chat" data-lenis-prevent role="dialog" aria-modal="true" aria-label="会客厅">
      <header class="chat-bar">
        <button class="chat-back" type="button" @click="closeChat">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M19 12H5M11 6l-6 6 6 6" />
          </svg>
          <span>回到会客屋</span>
        </button>

        <div class="chat-heading">
          <span class="chat-heading-cn">会客厅</span>
          <span class="chat-heading-en">Parlor</span>
        </div>

        <div class="chat-bar-right">
          <button
            class="chat-history"
            type="button"
            :aria-expanded="sidebarOpen"
            aria-label="查看对话记录"
            @click="sidebarOpen = !sidebarOpen"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h10" />
            </svg>
          </button>
          <span class="chat-user" :title="auth.user?.email || ''">
            <span class="chat-user-avatar" aria-hidden="true">{{ userInitial }}</span>
            <span class="chat-user-name">{{ auth.user?.name }}</span>
          </span>
        </div>
      </header>

      <div class="chat-body">
        <Transition name="scrim">
          <div v-if="sidebarOpen" class="chat-scrim" @click="sidebarOpen = false"></div>
        </Transition>

        <aside class="chat-side" :class="{ 'is-open': sidebarOpen }" aria-label="对话记录">
          <button class="chat-new" type="button" @click="newChat">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span>新对话</span>
            <i>New</i>
          </button>

          <p class="chat-side-label"><span class="dot"></span>对话记录</p>

          <p v-if="loadingList && !conversations.length" class="chat-side-note">正在翻找对话…</p>
          <p v-else-if="listError" class="chat-side-note chat-side-error">{{ listError }}</p>
          <p v-else-if="!conversations.length" class="chat-side-note">还没有对话。<br />说第一句话，这里就会留下记录。</p>

          <ul v-else class="chat-convs">
            <li
              v-for="c in conversations"
              :key="c.id"
              class="conv"
              :class="{ 'is-active': c.id === activeId }"
            >
              <button class="conv-main" type="button" @click="openConversation(c.id)">
                <span class="conv-title">{{ c.title || '新的对话' }}</span>
                <span class="conv-time">{{ relativeTime(c.updatedAt) }}</span>
              </button>
              <button
                class="conv-del"
                :class="{ 'is-confirm': confirmingId === c.id }"
                type="button"
                :aria-label="confirmingId === c.id ? '再点一次确认删除' : '删除这段对话'"
                @click="askDelete(c)"
              >
                <span v-if="confirmingId === c.id">确认</span>
                <svg v-else viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" />
                </svg>
              </button>
            </li>
          </ul>

          <div class="chat-side-foot">
            <p class="chat-status"><i></i>Agent 在线</p>
            <p class="chat-side-quote">这里是木花的个人 Agent 代她招待。<br />它说的话不一定等于她本人的想法。</p>
          </div>
        </aside>

        <main class="chat-main">
          <div ref="scroller" class="chat-scroll" @scroll.passive="onScroll">
            <div v-if="loadingMessages" class="chat-loading">正在展开这段对话…</div>

            <div v-else-if="showEmpty" class="chat-empty">
              <span class="chat-empty-mark" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d="M12 3.6l2.4 5 5.5.8-4 3.9.9 5.5L12 16.2l-4.8 2.6.9-5.5-4-3.9 5.5-.8z" />
                </svg>
              </span>
              <p class="label"><span class="dot"></span>PARLOR · 会客厅</p>
              <h2 class="chat-empty-title">有什么想聊的？</h2>
              <p class="chat-empty-sub">
                我是木花的 Agent，替她守着这间会客屋。<br />
                聊聊她正在做的事、这个网站，或者只是今晚的心情。
              </p>
              <div class="chat-suggest">
                <button
                  v-for="s in suggestions"
                  :key="s"
                  class="suggest-chip"
                  type="button"
                  @click="send(s)"
                >
                  {{ s }}
                </button>
              </div>
            </div>

            <div v-else class="chat-thread">
              <article
                v-for="m in messages"
                :key="m.id"
                class="msg"
                :class="`msg--${m.role}`"
              >
                <div class="msg-avatar" aria-hidden="true">
                  <svg v-if="m.role === 'assistant'" viewBox="0 0 24 24">
                    <path d="M12 3.6l2.4 5 5.5.8-4 3.9.9 5.5L12 16.2l-4.8 2.6.9-5.5-4-3.9 5.5-.8z" />
                  </svg>
                  <template v-else>{{ userInitial }}</template>
                </div>

                <div class="msg-body">
                  <div class="msg-meta">
                    <span class="msg-name">{{ m.role === 'assistant' ? '木花的 Agent' : auth.user?.name || '我' }}</span>
                    <time class="msg-time">{{ timeLabel(m.createdAt) }}</time>
                  </div>

                  <div class="msg-content">
                    <template v-if="m.role === 'assistant'">
                      <MessageBody v-if="m.content" :content="m.content" />
                      <span v-if="m.pending && !m.content" class="typing" aria-label="正在输入">
                        <i></i><i></i><i></i>
                      </span>
                      <span v-if="m.pending && m.content" class="typing-cursor" aria-hidden="true"></span>
                    </template>
                    <template v-else>{{ m.content }}</template>
                  </div>

                  <button
                    v-if="m.role === 'assistant' && m.content && !m.pending"
                    class="msg-copy"
                    type="button"
                    @click="copy(m)"
                  >
                    {{ copiedId === m.id ? '已复制' : '复制' }}
                  </button>
                </div>
              </article>
            </div>
          </div>

          <footer class="chat-composer-wrap">
            <div class="chat-composer-inner">
              <form class="chat-composer" @submit.prevent="send()">
                <textarea
                  ref="textarea"
                  v-model="input"
                  class="composer-input"
                  rows="1"
                  placeholder="说点什么…"
                  aria-label="输入消息"
                  :disabled="loadingMessages"
                  @input="resizeTextarea"
                  @keydown="onComposerKeydown"
                ></textarea>

                <button
                  v-if="streaming"
                  class="composer-stop"
                  type="button"
                  @click="stopStreaming"
                >
                  停止
                </button>
                <button
                  v-else
                  class="composer-send"
                  type="submit"
                  :disabled="!canSend"
                  aria-label="发送"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 19V5M6 11l6-6 6 6" />
                  </svg>
                </button>
              </form>

              <p class="composer-hint">
                <span>Enter 发送 · Shift + Enter 换行</span>
                <span v-if="backend.demo" class="composer-demo"><i></i>演示模式</span>
              </p>
              <p v-if="error" class="composer-error" role="alert">{{ error }}</p>
            </div>
          </footer>
        </main>
      </div>
    </section>
  </Teleport>
</template>

<style scoped>
.chat {
  position: fixed;
  inset: 0;
  z-index: 112;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  color: var(--paper);
  background:
    radial-gradient(900px 620px at 6% -6%, rgba(127, 216, 203, 0.07), transparent 60%),
    radial-gradient(900px 700px at 100% 0%, rgba(139, 123, 247, 0.09), transparent 58%),
    #070a14;
  animation: chatIn 0.6s var(--ease) both;
}

@keyframes chatIn {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

/* ---------- bar ---------- */

.chat-bar {
  position: relative;
  z-index: 6;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 16px;
  flex: none;
  height: 72px;
  padding: 0 clamp(16px, 3vw, 34px);
  border-bottom: 1px solid var(--line-soft);
  background: rgba(7, 10, 20, 0.62);
  backdrop-filter: blur(16px);
}

.chat-back {
  justify-self: start;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 8px 0;
  font-size: 11.5px;
  letter-spacing: 0.16em;
  color: var(--muted);
  transition: color 0.4s var(--ease);
}
.chat-back svg {
  width: 17px;
  height: 17px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.1;
  stroke-linecap: round;
  stroke-linejoin: round;
  transition: transform 0.5s var(--ease);
}
.chat-back:hover {
  color: var(--paper);
}
.chat-back:hover svg {
  transform: translateX(-4px);
}

.chat-heading {
  display: flex;
  align-items: baseline;
  gap: 12px;
}
.chat-heading-cn {
  font-family: var(--serif);
  font-size: 21px;
  letter-spacing: 0.16em;
  color: var(--paper);
}
.chat-heading-en {
  font-family: var(--serif);
  font-style: italic;
  font-size: 12.5px;
  letter-spacing: 0.08em;
  color: var(--gold-soft);
}

.chat-bar-right {
  justify-self: end;
  display: flex;
  align-items: center;
  gap: 14px;
}

.chat-history {
  display: none;
  width: 38px;
  height: 38px;
  place-items: center;
  border: 1px solid var(--line-soft);
  border-radius: 2px;
  color: var(--paper-soft);
  transition: border-color 0.4s var(--ease), color 0.4s var(--ease);
}
.chat-history svg {
  width: 17px;
  height: 17px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.1;
  stroke-linecap: round;
}
.chat-history:hover {
  border-color: rgba(232, 194, 122, 0.4);
  color: var(--gold);
}

.chat-user {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.chat-user-avatar {
  flex: none;
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  border: 1px solid var(--line);
  font-family: var(--serif);
  font-size: 12.5px;
  color: var(--paper-soft);
}
.chat-user-name {
  max-width: 140px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  letter-spacing: 0.08em;
  color: var(--muted);
}

/* ---------- body ---------- */

.chat-body {
  position: relative;
  display: flex;
  flex: 1;
  min-height: 0;
}

.chat-side {
  flex: none;
  display: flex;
  flex-direction: column;
  width: 274px;
  padding: 24px 18px 20px;
  border-right: 1px solid var(--line-soft);
  background: rgba(8, 11, 21, 0.55);
}

.chat-new {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 11px 14px;
  border: 1px solid var(--line);
  border-radius: 2px;
  font-size: 12px;
  letter-spacing: 0.14em;
  color: var(--paper-soft);
  transition: border-color 0.45s var(--ease), color 0.45s var(--ease), background 0.45s var(--ease);
}
.chat-new svg {
  width: 15px;
  height: 15px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.1;
  stroke-linecap: round;
}
.chat-new i {
  margin-left: auto;
  font-family: var(--serif);
  font-size: 12px;
  letter-spacing: 0.06em;
  color: var(--muted-dim);
}
.chat-new:hover {
  border-color: rgba(232, 194, 122, 0.45);
  background: rgba(232, 194, 122, 0.05);
  color: var(--gold);
}
.chat-new:hover i {
  color: var(--gold-soft);
}

.chat-side-label {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 26px 6px 10px;
  font-size: 10px;
  letter-spacing: 0.22em;
  color: var(--muted-dim);
}
.chat-side-label .dot {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--gold-soft);
}

.chat-side-note {
  margin: 4px 6px;
  font-size: 12px;
  line-height: 1.9;
  letter-spacing: 0.04em;
  color: var(--muted-dim);
}
.chat-side-error {
  color: #e39a8b;
}

.chat-convs {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 0 -6px;
  padding: 0 6px;
  list-style: none;
  scrollbar-width: thin;
  scrollbar-color: rgba(239, 233, 221, 0.14) transparent;
}

.conv {
  display: flex;
  align-items: center;
  gap: 2px;
  border-radius: 2px;
  transition: background 0.35s var(--ease);
}
.conv:hover {
  background: rgba(239, 233, 221, 0.04);
}
.conv.is-active {
  background: rgba(232, 194, 122, 0.07);
  box-shadow: inset 1px 0 0 var(--gold-soft);
}

.conv-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 11px 10px;
  text-align: left;
}
.conv-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  letter-spacing: 0.04em;
  color: var(--muted);
  transition: color 0.35s var(--ease);
}
.conv:hover .conv-title,
.conv.is-active .conv-title {
  color: var(--paper);
}
.conv-time {
  font-size: 10px;
  letter-spacing: 0.08em;
  color: var(--muted-dim);
}

.conv-del {
  flex: none;
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 2px;
  color: var(--muted-dim);
  opacity: 0.45;
  transition: opacity 0.35s var(--ease), color 0.35s var(--ease);
}
.conv:hover .conv-del,
.conv.is-active .conv-del,
.conv-del.is-confirm,
.conv-del:focus-visible {
  opacity: 1;
}
.conv-del svg {
  width: 15px;
  height: 15px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.1;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.conv-del:hover {
  color: #e39a8b;
}
.conv-del.is-confirm {
  width: auto;
  padding: 0 10px;
  font-size: 10.5px;
  letter-spacing: 0.14em;
  color: #e39a8b;
}

.chat-side-foot {
  flex: none;
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid var(--line-soft);
}
.chat-status {
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 10.5px;
  letter-spacing: 0.16em;
  color: var(--paper-soft);
}
.chat-status i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--mint);
  box-shadow: 0 0 8px rgba(127, 216, 203, 0.8);
  animation: chatPulse 2.6s ease-in-out infinite;
}
.chat-side-quote {
  margin-top: 9px;
  font-family: var(--serif);
  font-size: 11.5px;
  line-height: 1.85;
  letter-spacing: 0.03em;
  color: var(--muted-dim);
}

/* ---------- main ---------- */

.chat-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.chat-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 34px clamp(16px, 4vw, 44px) 22px;
  scrollbar-width: thin;
  scrollbar-color: rgba(239, 233, 221, 0.14) transparent;
}

.chat-loading {
  padding: 60px 0;
  text-align: center;
  font-size: 12px;
  letter-spacing: 0.14em;
  color: var(--muted-dim);
}

.chat-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100%;
  padding: 36px 0 30px;
  text-align: center;
}
.chat-empty-mark {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  margin-bottom: 26px;
  border: 1px solid rgba(232, 194, 122, 0.35);
  border-radius: 50%;
  background: rgba(232, 194, 122, 0.05);
}
.chat-empty-mark svg {
  width: 17px;
  height: 17px;
  fill: var(--gold);
  animation: chatTwinkle 4.5s ease-in-out infinite;
}
.chat-empty .label {
  justify-content: center;
}
.chat-empty-title {
  margin-top: 20px;
  font-family: var(--serif);
  font-weight: 400;
  font-size: clamp(34px, 4.4vw, 54px);
  line-height: 1.2;
  letter-spacing: 0.06em;
  color: var(--paper);
}
.chat-empty-sub {
  margin-top: 22px;
  font-family: var(--serif);
  font-size: 15px;
  line-height: 2;
  letter-spacing: 0.04em;
  color: var(--muted);
}
.chat-suggest {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  margin-top: 34px;
}
.suggest-chip {
  padding: 10px 18px;
  border: 1px solid var(--line);
  border-radius: 999px;
  font-size: 12.5px;
  letter-spacing: 0.06em;
  color: var(--paper-soft);
  transition: border-color 0.4s var(--ease), color 0.4s var(--ease), background 0.4s var(--ease);
}
.suggest-chip:hover {
  border-color: rgba(232, 194, 122, 0.5);
  background: rgba(232, 194, 122, 0.05);
  color: var(--gold);
}

/* ---------- messages ---------- */

.chat-thread {
  display: flex;
  flex-direction: column;
  gap: 30px;
  width: min(780px, 100%);
  margin: 0 auto;
  padding-bottom: 8px;
}

.msg {
  display: flex;
  align-items: flex-start;
  gap: 14px;
}
.msg--user {
  flex-direction: row-reverse;
}

.msg-avatar {
  flex: none;
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  margin-top: 20px;
  border: 1px solid var(--line);
  border-radius: 50%;
  font-family: var(--serif);
  font-size: 13px;
  color: var(--muted);
}
.msg--assistant .msg-avatar {
  border-color: rgba(232, 194, 122, 0.4);
  background: rgba(232, 194, 122, 0.06);
  color: var(--gold);
}
.msg--assistant .msg-avatar svg {
  width: 13px;
  height: 13px;
  fill: var(--gold);
}

.msg-body {
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}
.msg--user .msg-body {
  align-items: flex-end;
  max-width: min(80%, 620px);
}
.msg--assistant .msg-body {
  flex: 1;
}

.msg-meta {
  display: flex;
  align-items: baseline;
  gap: 10px;
  font-size: 10.5px;
  letter-spacing: 0.1em;
  color: var(--muted-dim);
}
.msg-name {
  color: var(--muted);
}

.msg-content {
  font-size: 14.5px;
  line-height: 1.95;
  letter-spacing: 0.03em;
  color: var(--paper-soft);
  word-break: break-word;
}
.msg--user .msg-content {
  padding: 11px 16px;
  border: 1px solid rgba(232, 194, 122, 0.16);
  border-radius: 3px 3px 1px 3px;
  background: rgba(232, 194, 122, 0.07);
  color: var(--paper);
  white-space: pre-wrap;
}
.msg--assistant .msg-content {
  width: 100%;
}

.msg-copy {
  padding: 2px 0;
  font-size: 10.5px;
  letter-spacing: 0.16em;
  color: var(--muted-dim);
  opacity: 0.6;
  transition: color 0.35s var(--ease), opacity 0.35s var(--ease);
}
.msg:hover .msg-copy,
.msg-copy:focus-visible {
  opacity: 1;
}
.msg-copy:hover {
  color: var(--gold);
}

.typing {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 24px;
}
.typing i {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--gold-soft);
  animation: chatTyping 1.3s ease-in-out infinite;
}
.typing i:nth-child(2) {
  animation-delay: 0.18s;
}
.typing i:nth-child(3) {
  animation-delay: 0.36s;
}

.typing-cursor {
  display: inline-block;
  width: 2px;
  height: 1.05em;
  margin-left: 3px;
  vertical-align: text-bottom;
  background: var(--gold);
  animation: chatBlink 1s steps(2, start) infinite;
}

/* ---------- composer ---------- */

.chat-composer-wrap {
  flex: none;
  padding: 6px clamp(16px, 4vw, 44px) 18px;
  background: linear-gradient(to top, rgba(7, 10, 20, 0.94) 55%, rgba(7, 10, 20, 0));
}
.chat-composer-inner {
  width: min(780px, 100%);
  margin: 0 auto;
}

.chat-composer {
  display: flex;
  align-items: flex-end;
  gap: 10px;
  padding: 9px 10px 9px 18px;
  border: 1px solid var(--line);
  border-radius: 4px;
  background: rgba(10, 14, 27, 0.86);
  transition: border-color 0.45s var(--ease), box-shadow 0.45s var(--ease);
}
.chat-composer:focus-within {
  border-color: rgba(232, 194, 122, 0.45);
  box-shadow: 0 0 0 1px rgba(232, 194, 122, 0.08);
}

.composer-input {
  flex: 1;
  min-width: 0;
  min-height: 30px;
  max-height: 168px;
  padding: 5px 0;
  border: 0;
  outline: none;
  resize: none;
  background: transparent;
  font-family: var(--serif);
  font-size: 17px;
  line-height: 1.7;
  letter-spacing: 0.03em;
  color: var(--paper);
}
.composer-input::placeholder {
  color: var(--muted-dim);
}
.composer-input:disabled {
  opacity: 0.5;
}

.composer-send {
  flex: none;
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: var(--gold);
  color: #0a0e1b;
  transition: background 0.4s var(--ease), transform 0.4s var(--ease), opacity 0.4s var(--ease);
}
.composer-send svg {
  width: 18px;
  height: 18px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.4;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.composer-send:hover:not(:disabled) {
  background: #f0cf8c;
  transform: translateY(-1px);
}
.composer-send:disabled {
  opacity: 0.32;
}

.composer-stop {
  flex: none;
  height: 42px;
  padding: 0 18px;
  border: 1px solid var(--line);
  border-radius: 2px;
  font-size: 11px;
  letter-spacing: 0.16em;
  color: var(--paper-soft);
  transition: border-color 0.4s var(--ease), color 0.4s var(--ease);
}
.composer-stop:hover {
  border-color: rgba(232, 194, 122, 0.45);
  color: var(--gold);
}

.composer-hint {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  margin-top: 8px;
  font-size: 10px;
  letter-spacing: 0.12em;
  color: var(--muted-dim);
}
.composer-demo {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: var(--gold-soft);
}
.composer-demo i {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--gold-soft);
}
.composer-error {
  margin-top: 6px;
  font-size: 11.5px;
  letter-spacing: 0.04em;
  color: #e39a8b;
}

/* ---------- scrim / transitions ---------- */

.chat-scrim {
  display: none;
}

.scrim-enter-active,
.scrim-leave-active {
  transition: opacity 0.4s var(--ease);
}
.scrim-enter-from,
.scrim-leave-to {
  opacity: 0;
}

/* ---------- mobile ---------- */

@media (max-width: 860px) {
  .chat-bar {
    height: 64px;
    padding: 0 16px;
    gap: 10px;
  }
  .chat-back span {
    display: none;
  }
  .chat-heading-cn {
    font-size: 18px;
  }
  .chat-heading-en {
    display: none;
  }
  .chat-history {
    display: grid;
  }
  .chat-user-name {
    display: none;
  }
  .chat-user {
    gap: 0;
  }

  .chat-side {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    z-index: 5;
    width: min(304px, 86vw);
    background: rgba(8, 11, 21, 0.98);
    transform: translateX(-100%);
    transition: transform 0.55s var(--ease);
    box-shadow: 0 0 0 rgba(0, 0, 0, 0);
  }
  .chat-side.is-open {
    transform: none;
    box-shadow: 40px 0 90px rgba(0, 0, 0, 0.55);
  }
  .chat-scrim {
    display: block;
    position: absolute;
    inset: 0;
    z-index: 4;
    background: rgba(4, 6, 12, 0.62);
    backdrop-filter: blur(2px);
  }

  .chat-scroll {
    padding: 24px 16px 16px;
  }
  .chat-composer-wrap {
    padding: 6px 16px 14px;
  }
  .composer-input {
    font-size: 16px;
  }
  .composer-hint > span:first-child {
    display: none;
  }
  .composer-hint {
    justify-content: flex-end;
  }
  .msg {
    gap: 10px;
  }
  .msg-avatar {
    width: 28px;
    height: 28px;
    margin-top: 18px;
  }
  .msg--user .msg-body {
    max-width: 86%;
  }
  .chat-thread {
    gap: 24px;
  }
  .chat-suggest {
    margin-top: 26px;
    gap: 8px;
  }
  .suggest-chip {
    padding: 9px 14px;
    font-size: 12px;
  }
}

@keyframes chatTyping {
  0%, 60%, 100% {
    opacity: 0.25;
    transform: translateY(0);
  }
  30% {
    opacity: 1;
    transform: translateY(-3px);
  }
}

@keyframes chatBlink {
  to {
    opacity: 0;
  }
}

@keyframes chatTwinkle {
  0%, 100% {
    opacity: 0.55;
  }
  50% {
    opacity: 1;
  }
}

@keyframes chatPulse {
  0%, 100% {
    opacity: 0.55;
  }
  50% {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .typing i,
  .chat-status i,
  .chat-empty-mark svg,
  .typing-cursor {
    animation: none;
  }
}
</style>
