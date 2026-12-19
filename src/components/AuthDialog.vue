<script setup>
import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { signIn, signUp } from '../lib/auth'
import { backend } from '../lib/api'
import { ui, closeAuth, finishAuth, lockScroll, unlockScroll } from '../lib/ui'

const mode = computed(() => ui.authMode)
const isRegister = computed(() => ui.authMode === 'register')

const form = reactive({ name: '', email: '', password: '' })
const error = ref('')
const busy = ref(false)
const showPassword = ref(false)

const panel = ref(null)
let lastFocused = null

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const copy = computed(() =>
  isRegister.value
    ? {
        kicker: 'WELCOME IN',
        title: ['留个', '名字'],
        lede: '注册只需要一个邮箱，再给自己起个名字。以后推门进来，门会认得你。',
        submit: '留个位置',
        submitEn: 'Join',
        busy: '正在为你留座…',
        switchTip: '已经有账号了？',
        switchAction: '去登录',
      }
    : {
        kicker: 'WELCOME BACK',
        title: ['推门', '进来'],
        lede: '登录之后，可以推开会客厅的门，和木花的 Agent 说说话。',
        submit: '推门进去',
        submitEn: 'Enter',
        busy: '正在推门…',
        switchTip: '还没有账号？',
        switchAction: '去注册',
      },
)

function focusFirst() {
  const el = panel.value?.querySelector('.field-input')
  el?.focus({ preventScroll: true })
}

function switchMode(next) {
  if (busy.value || ui.authMode === next) return
  ui.authMode = next
  error.value = ''
  showPassword.value = false
  form.password = ''
  nextTick(focusFirst)
}

function onKeydown(e) {
  if (e.key === 'Escape') {
    e.preventDefault()
    closeAuth()
    return
  }
  if (e.key !== 'Tab' || !panel.value) return
  const items = [...panel.value.querySelectorAll('button, input, a[href]')].filter(
    (el) => !el.disabled && el.offsetParent !== null,
  )
  if (items.length === 0) return
  const first = items[0]
  const last = items[items.length - 1]
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault()
    last.focus()
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault()
    first.focus()
  }
}

watch(
  () => ui.authOpen,
  (open) => {
    if (open) {
      lastFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null
      error.value = ''
      busy.value = false
      showPassword.value = false
      // 每次打开都是干净的表单：上一位住客留下的邮箱 / 昵称不应跟着带进来
      form.name = ''
      form.email = ''
      form.password = ''
      lockScroll()
      document.addEventListener('keydown', onKeydown)
      nextTick(focusFirst)
    } else {
      unlockScroll()
      document.removeEventListener('keydown', onKeydown)
      const target = lastFocused
      lastFocused = null
      if (target && document.contains(target)) target.focus({ preventScroll: true })
    }
  },
)

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
  if (ui.authOpen) unlockScroll()
})

async function submit() {
  if (busy.value) return
  error.value = ''

  const name = form.name.trim()
  const email = form.email.trim().toLowerCase()
  const password = form.password

  if (isRegister.value) {
    if (name.length < 2) return (error.value = '昵称至少两个字')
    if (name.length > 24) return (error.value = '昵称最多 24 个字')
  }
  if (!email) return (error.value = '把邮箱填上吧')
  if (!EMAIL_RE.test(email)) return (error.value = '邮箱格式好像不太对')
  if (!password) return (error.value = '把密码填上吧')
  if (isRegister.value && password.length < 8) return (error.value = '密码至少 8 位')
  if (isRegister.value && password.length > 72) return (error.value = '密码最多 72 位')

  busy.value = true
  try {
    if (isRegister.value) await signUp({ name, email, password })
    else await signIn({ email, password })
    form.password = ''
    finishAuth()
  } catch (err) {
    error.value = err?.message || '出了点小问题，再试一次'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <Teleport to="body">
    <Transition name="auth">
      <div v-if="ui.authOpen" class="auth" @mousedown.self="closeAuth">
        <div
          ref="panel"
          class="auth-panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-title"
          aria-describedby="auth-desc"
        >
          <button class="auth-close" type="button" aria-label="关闭" @click="closeAuth">
            <span></span>
            <span></span>
          </button>

          <aside class="auth-aside">
            <p class="label"><span class="dot"></span>{{ copy.kicker }}</p>
            <h2 id="auth-title" class="auth-title">
              <span>{{ copy.title[0] }}</span>
              <span class="auth-title-gold">{{ copy.title[1] }}</span>
            </h2>
            <p id="auth-desc" class="auth-lede">{{ copy.lede }}</p>

            <div class="auth-orbit" aria-hidden="true">
              <svg viewBox="0 0 400 400">
                <circle cx="200" cy="200" r="188" class="ring ring--dash" />
                <circle cx="200" cy="200" r="140" class="ring ring--thin" />
                <circle cx="200" cy="200" r="88" class="ring ring--faint" />
                <circle cx="200" cy="12" r="2.6" class="ring-dot" />
              </svg>
            </div>

            <p class="auth-aside-foot">
              <span>木花会客屋</span>
              <i></i>
              <span>MUHUA'S ROOM</span>
            </p>
          </aside>

          <section class="auth-main">
            <div class="auth-tabs" role="tablist" aria-label="登录或注册">
              <button
                class="auth-tab"
                type="button"
                role="tab"
                :aria-selected="!isRegister"
                :class="{ 'is-active': !isRegister }"
                @click="switchMode('login')"
              >
                <span class="tab-cn">登录</span>
                <span class="tab-en">Sign in</span>
              </button>
              <button
                class="auth-tab"
                type="button"
                role="tab"
                :aria-selected="isRegister"
                :class="{ 'is-active': isRegister }"
                @click="switchMode('register')"
              >
                <span class="tab-cn">注册</span>
                <span class="tab-en">Join</span>
              </button>
            </div>

            <form class="auth-form" novalidate @submit.prevent="submit">
              <Transition name="field">
                <label v-if="isRegister" class="field">
                  <span class="field-label">昵称 <i>Name</i></span>
                  <input
                    v-model="form.name"
                    class="field-input"
                    type="text"
                    name="name"
                    autocomplete="nickname"
                    maxlength="24"
                    placeholder="怎么称呼你"
                    :disabled="busy"
                  />
                </label>
              </Transition>

              <label class="field">
                <span class="field-label">邮箱 <i>Email</i></span>
                <input
                  v-model="form.email"
                  class="field-input"
                  type="email"
                  name="email"
                  inputmode="email"
                  autocomplete="email"
                  autocapitalize="off"
                  spellcheck="false"
                  maxlength="120"
                  placeholder="you@example.com"
                  :disabled="busy"
                />
              </label>

              <label class="field">
                <span class="field-label">
                  密码 <i>Password</i>
                  <span v-if="isRegister" class="field-hint">至少 8 位</span>
                </span>
                <span class="field-wrap">
                  <input
                    v-model="form.password"
                    class="field-input field-input--password"
                    :type="showPassword ? 'text' : 'password'"
                    name="password"
                    :autocomplete="isRegister ? 'new-password' : 'current-password'"
                    maxlength="72"
                    placeholder="········"
                    :disabled="busy"
                  />
                  <button
                    class="field-eye"
                    type="button"
                    :aria-label="showPassword ? '隐藏密码' : '显示密码'"
                    :aria-pressed="showPassword"
                    @click="showPassword = !showPassword"
                  >
                    {{ showPassword ? '隐藏' : '显示' }}
                  </button>
                </span>
              </label>

              <p class="auth-error" role="alert" aria-live="polite">{{ error }}</p>

              <button class="auth-submit" type="submit" :disabled="busy">
                <span class="submit-cn">{{ busy ? copy.busy : copy.submit }}</span>
                <span class="submit-en">{{ copy.submitEn }}</span>
                <svg class="submit-arrow" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
            </form>

            <p class="auth-switch">
              {{ copy.switchTip }}
              <button
                class="auth-switch-btn u-link"
                type="button"
                @click="switchMode(isRegister ? 'login' : 'register')"
              >
                {{ copy.switchAction }}
              </button>
            </p>

            <p v-if="backend.demo" class="auth-demo">
              <span class="demo-dot"></span>
              演示模式 · 后端尚未连接，账号与对话只保存在这个浏览器里
            </p>
          </section>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.auth {
  position: fixed;
  inset: 0;
  z-index: 116;
  display: grid;
  place-items: center;
  padding: clamp(16px, 4vw, 48px);
  background: rgba(4, 6, 12, 0.74);
  backdrop-filter: blur(12px) saturate(120%);
  -webkit-backdrop-filter: blur(12px) saturate(120%);
  overflow-y: auto;
}
.auth::before {
  content: '';
  position: absolute;
  left: 50%;
  top: 50%;
  width: min(1100px, 120vw);
  height: min(760px, 90vh);
  transform: translate(-50%, -50%);
  background:
    radial-gradient(closest-side, rgba(127, 216, 203, 0.09), transparent 70%),
    radial-gradient(closest-side at 80% 70%, rgba(139, 123, 247, 0.1), transparent 70%);
  pointer-events: none;
}

.auth-panel {
  position: relative;
  width: min(940px, 100%);
  max-height: min(88svh, 740px);
  display: grid;
  grid-template-columns: minmax(0, 0.84fr) minmax(0, 1fr);
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 3px;
  background: rgba(9, 12, 24, 0.94);
  box-shadow:
    0 50px 140px rgba(0, 0, 0, 0.6),
    0 0 0 1px rgba(239, 233, 221, 0.02) inset;
  backdrop-filter: blur(22px) saturate(125%);
  -webkit-backdrop-filter: blur(22px) saturate(125%);
}

.auth-close {
  position: absolute;
  top: 14px;
  right: 14px;
  z-index: 3;
  width: 44px;
  height: 44px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  transition: background 0.4s var(--ease);
}
.auth-close span {
  position: absolute;
  width: 17px;
  height: 1px;
  background: var(--muted);
  transition:
    background 0.4s var(--ease),
    transform 0.6s var(--ease);
}
.auth-close span:first-child {
  transform: rotate(45deg);
}
.auth-close span:last-child {
  transform: rotate(-45deg);
}
.auth-close:hover {
  background: rgba(239, 233, 221, 0.06);
}
.auth-close:hover span {
  background: var(--gold);
  transform: rotate(135deg);
}
.auth-close:hover span:last-child {
  transform: rotate(45deg);
}

/* ------------------------------------------------------------ 左侧 */
.auth-aside {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: 46px 40px 36px;
  overflow: hidden;
  border-right: 1px solid var(--line-soft);
  background:
    radial-gradient(130% 90% at 0% 0%, rgba(127, 216, 203, 0.1), transparent 55%),
    radial-gradient(120% 90% at 100% 100%, rgba(139, 123, 247, 0.16), transparent 62%),
    rgba(7, 10, 20, 0.5);
}
.auth-title {
  margin-top: 34px;
  font-family: var(--serif);
  font-size: clamp(46px, 5vw, 66px);
  font-weight: 300;
  line-height: 1.18;
  letter-spacing: 0.06em;
  color: var(--paper);
}
.auth-title span {
  display: block;
}
.auth-title-gold {
  color: var(--gold);
  text-shadow: 0 0 50px rgba(232, 194, 122, 0.22);
}
.auth-lede {
  position: relative;
  z-index: 1;
  margin-top: 26px;
  max-width: 20em;
  font-family: var(--serif);
  font-size: 15px;
  line-height: 2;
  letter-spacing: 0.06em;
  color: var(--muted);
}
.auth-orbit {
  position: absolute;
  right: -150px;
  bottom: -160px;
  width: 400px;
  height: 400px;
  opacity: 0.55;
  pointer-events: none;
  animation: auth-orbit-spin 90s linear infinite;
}
.auth-orbit svg {
  width: 100%;
  height: 100%;
  fill: none;
}
.ring {
  stroke: rgba(232, 194, 122, 0.3);
}
.ring--dash {
  stroke-dasharray: 1 12;
  stroke-linecap: round;
}
.ring--thin {
  stroke: rgba(239, 233, 221, 0.1);
}
.ring--faint {
  stroke: rgba(127, 216, 203, 0.14);
  stroke-dasharray: 2 20;
}
.ring-dot {
  fill: rgba(232, 194, 122, 0.85);
}
@keyframes auth-orbit-spin {
  to {
    rotate: 360deg;
  }
}
.auth-aside-foot {
  position: relative;
  z-index: 1;
  margin-top: auto;
  padding-top: 28px;
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 9px;
  letter-spacing: 0.3em;
  text-transform: uppercase;
  color: var(--muted-dim);
}
.auth-aside-foot i {
  width: 26px;
  height: 1px;
  background: var(--line);
}

/* ------------------------------------------------------------ 右侧 */
.auth-main {
  display: flex;
  flex-direction: column;
  padding: 44px clamp(26px, 4vw, 52px) 34px;
  overflow-y: auto;
  scrollbar-width: thin;
}

.auth-tabs {
  display: flex;
  gap: 34px;
  border-bottom: 1px solid var(--line-soft);
}
.auth-tab {
  position: relative;
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
  padding: 0 0 15px;
  color: var(--muted-dim);
  transition: color 0.4s var(--ease);
}
.auth-tab::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  height: 1px;
  background: var(--gold);
  transform: scaleX(0);
  transform-origin: right;
  transition: transform 0.6s var(--ease);
}
.auth-tab.is-active {
  color: var(--paper);
}
.auth-tab.is-active::after {
  transform: scaleX(1);
  transform-origin: left;
}
.auth-tab:hover {
  color: var(--paper);
}
.tab-cn {
  font-family: var(--serif);
  font-size: 21px;
  font-weight: 400;
  letter-spacing: 0.14em;
}
.tab-en {
  font-family: var(--serif);
  font-style: italic;
  font-size: 12px;
  letter-spacing: 0.1em;
  color: var(--muted-dim);
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 24px;
  margin-top: 34px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.field-label {
  display: flex;
  align-items: baseline;
  gap: 8px;
  font-size: 10.5px;
  font-weight: 500;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--muted);
}
.field-label i {
  font-family: var(--serif);
  font-size: 12px;
  font-style: italic;
  letter-spacing: 0.08em;
  text-transform: none;
  color: var(--muted-dim);
}
.field-hint {
  margin-left: auto;
  font-size: 10px;
  letter-spacing: 0.12em;
  color: var(--muted-dim);
}
.field-wrap {
  position: relative;
  display: block;
}
.field-input {
  width: 100%;
  height: 44px;
  padding: 0 0 6px;
  border: 0;
  border-bottom: 1px solid var(--line);
  border-radius: 0;
  background: transparent;
  color: var(--paper);
  font-family: var(--serif);
  font-size: 20px;
  font-weight: 300;
  letter-spacing: 0.04em;
  outline: none;
  transition: border-color 0.45s var(--ease);
  -webkit-appearance: none;
  appearance: none;
}
.field-input--password {
  padding-right: 56px;
  letter-spacing: 0.16em;
}
.field-input::placeholder {
  color: var(--muted-dim);
  opacity: 0.6;
  font-size: 17px;
  letter-spacing: 0.06em;
}
.field-input:hover {
  border-bottom-color: rgba(239, 233, 221, 0.24);
}
.field-input:focus {
  border-bottom-color: var(--gold);
  box-shadow: 0 1px 0 0 rgba(232, 194, 122, 0.45);
}
.field-input:-webkit-autofill,
.field-input:-webkit-autofill:focus {
  -webkit-text-fill-color: var(--paper);
  -webkit-box-shadow: 0 0 0 1000px #0b0f1d inset;
  caret-color: var(--paper);
  transition: background-color 9999s ease-out;
}
.field-eye {
  position: absolute;
  right: 0;
  bottom: 8px;
  padding: 4px 0 4px 10px;
  font-size: 10.5px;
  letter-spacing: 0.16em;
  color: var(--muted-dim);
  transition: color 0.4s var(--ease);
}
.field-eye:hover {
  color: var(--gold);
}

.auth-error {
  min-height: 1.5em;
  margin-top: -4px;
  font-size: 12.5px;
  letter-spacing: 0.06em;
  line-height: 1.5;
  color: #e39a8b;
}
.auth-error:not(:empty)::before {
  content: '';
  display: inline-block;
  width: 4px;
  height: 4px;
  margin-right: 8px;
  border-radius: 50%;
  background: currentColor;
  translate: 0 -2px;
}

.auth-submit {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  height: 52px;
  padding: 0 22px;
  margin-top: -6px;
  background: var(--gold);
  color: #0a0e1b;
  overflow: hidden;
  transition:
    background 0.4s var(--ease),
    opacity 0.3s,
    transform 0.4s var(--ease);
}
.auth-submit::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(100deg, transparent 20%, rgba(255, 255, 255, 0.35) 50%, transparent 80%);
  transform: translateX(-110%);
  transition: transform 0.9s var(--ease);
}
.auth-submit:hover:not(:disabled)::before {
  transform: translateX(110%);
}
.auth-submit:hover:not(:disabled) {
  background: #f0cf8c;
}
.auth-submit:active:not(:disabled) {
  transform: translateY(1px);
}
.auth-submit:disabled {
  opacity: 0.55;
  cursor: default;
}
.submit-cn {
  font-family: var(--serif);
  font-size: 18px;
  letter-spacing: 0.18em;
}
.submit-en {
  font-family: var(--serif);
  font-style: italic;
  font-size: 12px;
  letter-spacing: 0.1em;
  opacity: 0.65;
}
.submit-arrow {
  width: 20px;
  height: 20px;
  margin-left: auto;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.2;
  transition: transform 0.5s var(--ease);
}
.auth-submit:hover:not(:disabled) .submit-arrow {
  transform: translateX(5px);
}

.auth-switch {
  margin-top: 22px;
  font-size: 12px;
  letter-spacing: 0.08em;
  color: var(--muted-dim);
}
.auth-switch-btn {
  margin-left: 6px;
  color: var(--gold-soft);
  transition: color 0.4s var(--ease);
}
.auth-switch-btn:hover {
  color: var(--gold);
}

.auth-demo {
  margin-top: auto;
  padding-top: 26px;
  display: flex;
  align-items: baseline;
  gap: 8px;
  font-size: 10.5px;
  line-height: 1.6;
  letter-spacing: 0.08em;
  color: var(--muted-dim);
}
.demo-dot {
  flex: none;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--mint);
  box-shadow: 0 0 8px rgba(127, 216, 203, 0.8);
  translate: 0 -2px;
}

/* ------------------------------------------------------------ 过渡 */
.auth-enter-active,
.auth-leave-active {
  transition: opacity 0.5s var(--ease);
}
.auth-enter-active .auth-panel,
.auth-leave-active .auth-panel {
  transition:
    transform 0.55s var(--ease),
    opacity 0.45s var(--ease);
}
.auth-enter-from,
.auth-leave-to {
  opacity: 0;
}
.auth-enter-from .auth-panel,
.auth-leave-to .auth-panel {
  opacity: 0;
  transform: translateY(26px) scale(0.985);
}

.field-enter-active,
.field-leave-active {
  transition:
    opacity 0.35s var(--ease),
    transform 0.35s var(--ease);
}
.field-enter-from,
.field-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@media (max-width: 760px) {
  .auth-panel {
    grid-template-columns: 1fr;
    max-height: 92svh;
  }
  .auth-aside {
    padding: 30px 26px 24px;
    border-right: 0;
    border-bottom: 1px solid var(--line-soft);
  }
  .auth-title {
    margin-top: 18px;
    font-size: clamp(32px, 9vw, 42px);
    line-height: 1.15;
  }
  .auth-title span {
    display: inline;
  }
  .auth-lede,
  .auth-orbit {
    display: none;
  }
  .auth-aside-foot {
    display: none;
  }
  .auth-main {
    padding: 28px 26px 26px;
    overflow: visible;
  }
  .auth-form {
    margin-top: 26px;
    gap: 20px;
  }
  .auth-close {
    top: 8px;
    right: 8px;
  }
  .auth-tab {
    padding-bottom: 12px;
  }
  .tab-cn {
    font-size: 19px;
  }
  .field-input {
    font-size: 18px;
  }
  .auth-submit {
    height: 50px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .auth-orbit {
    animation: none;
  }
}
</style>
