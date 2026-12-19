<script setup>
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { auth, signOut } from '../lib/auth.js'
import { closeChat, lockScroll, openAuth, openChat, unlockScroll } from '../lib/ui.js'

const lenis = inject('lenis', null)

const items = [
  { label: '关于', en: 'About', href: '#about' },
  { label: '喜欢', en: 'Likes', href: '#likes' },
  { label: '审美', en: 'Aesthetic', href: '#aesthetic' },
  { label: '联系', en: 'Contact', href: '#contact' },
  { label: '会客', en: 'Parlor', href: '#chat', chat: true },
]

const scrolled = ref(false)
const menuOpen = ref(false)
const userMenuOpen = ref(false)
const active = ref('')
let observer

const initial = computed(() => (auth.user?.name || '我').trim().slice(0, 1).toUpperCase())

function onScroll() {
  scrolled.value = window.scrollY > 24
}

function go(item) {
  menuOpen.value = false
  userMenuOpen.value = false
  if (item.chat) {
    nextTick(() => openChat())
    return
  }
  const target = document.querySelector(item.href)
  if (!target) return
  if (lenis?.value) {
    lenis.value.scrollTo(item.href, { offset: -64, duration: 1.5 })
  } else {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

function onKey(e) {
  if (e.key !== 'Escape') return
  menuOpen.value = false
  userMenuOpen.value = false
}

function onResize() {
  if (window.innerWidth > 860) menuOpen.value = false
}

function onDocPointer(e) {
  if (!userMenuOpen.value) return
  if (e.target instanceof Element && e.target.closest('.account-wrap')) return
  userMenuOpen.value = false
}

function toggleUserMenu() {
  userMenuOpen.value = !userMenuOpen.value
}

function signInFromNav() {
  userMenuOpen.value = false
  openAuth('login')
}

function chatFromMenu() {
  menuOpen.value = false
  userMenuOpen.value = false
  nextTick(() => openChat())
}

function authFromMenu() {
  menuOpen.value = false
  nextTick(() => openAuth('login'))
}

async function logout() {
  userMenuOpen.value = false
  menuOpen.value = false
  closeChat()
  await signOut()
}

watch(menuOpen, (open) => {
  if (open) lockScroll()
  else unlockScroll()
})

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('keydown', onKey)
  window.addEventListener('resize', onResize)
  document.addEventListener('pointerdown', onDocPointer)
  onScroll()

  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) active.value = `#${entry.target.id}`
      }
    },
    { rootMargin: '-42% 0px -52% 0px', threshold: 0 },
  )
  document.querySelectorAll('section[id]').forEach((s) => observer.observe(s))
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('resize', onResize)
  document.removeEventListener('pointerdown', onDocPointer)
  observer?.disconnect()
  if (menuOpen.value) unlockScroll()
})
</script>

<template>
  <header class="nav" :class="{ 'is-scrolled': scrolled, 'is-open': menuOpen }">
    <div class="nav-inner container">
      <a href="#top" class="brand" aria-label="木花会客屋，回到顶部" @click.prevent="go({ href: '#top' })">
        <svg class="brand-star" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 1l2 7.6L21.6 11 14 13l-2 8-2-8-7.6-2L10 8.6z" />
        </svg>
        <span class="brand-cn">木花</span>
        <span class="brand-sub">会客屋</span>
      </a>

      <nav class="nav-links" aria-label="主导航">
        <a
          v-for="(item, i) in items"
          :key="item.href"
          :href="item.href"
          class="nav-link"
          :class="{ 'is-active': active === item.href }"
          @click.prevent="go(item)"
        >
          <span class="nav-idx">0{{ i + 1 }}</span>
          <span class="nav-label">{{ item.label }}</span>
          <span class="nav-en">{{ item.en }}</span>
        </a>
      </nav>

      <div class="nav-right">
        <div class="nav-account">
          <button v-if="!auth.user" class="account-btn" type="button" @click="signInFromNav">
            <span class="account-dot" aria-hidden="true"></span>
            <span>登录</span>
            <span class="account-en">Sign in</span>
          </button>

          <div v-else class="account-wrap">
            <button
              class="account-chip"
              type="button"
              :aria-expanded="userMenuOpen"
              aria-haspopup="menu"
              :aria-label="`账号：${auth.user.name}`"
              @click="toggleUserMenu"
            >
              <span class="account-avatar" aria-hidden="true">{{ initial }}</span>
              <span class="account-name">{{ auth.user.name }}</span>
              <svg class="account-caret" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>

            <Transition name="pop">
              <div v-if="userMenuOpen" class="account-menu" role="menu">
                <button class="account-item" type="button" role="menuitem" @click="chatFromMenu">
                  会客厅 <i>Parlor</i>
                </button>
                <button class="account-item" type="button" role="menuitem" @click="logout">
                  退出登录 <i>Sign out</i>
                </button>
              </div>
            </Transition>
          </div>
        </div>

        <button
          class="menu-btn"
          type="button"
          :aria-expanded="menuOpen"
          aria-controls="mobile-menu"
          :aria-label="menuOpen ? '关闭菜单' : '打开菜单'"
          @click="menuOpen = !menuOpen"
        >
          <span></span>
          <span></span>
        </button>
      </div>
    </div>
  </header>

  <Transition name="menu">
    <div v-if="menuOpen" id="mobile-menu" class="menu">
      <div class="menu-inner container">
        <p class="label"><span class="dot"></span>木花会客屋</p>
        <nav aria-label="移动端导航">
          <a
            v-for="(item, i) in items"
            :key="item.href"
            :href="item.href"
            class="menu-link"
            @click.prevent="go(item)"
          >
            <span class="menu-idx">0{{ i + 1 }}</span>
            <span class="menu-cn">{{ item.label }}</span>
            <span class="menu-en">{{ item.en }}</span>
          </a>
        </nav>

        <div class="menu-account">
          <template v-if="!auth.user">
            <button class="menu-auth" type="button" @click="authFromMenu">
              <span>登录 / 注册</span>
              <i>Sign in</i>
            </button>
          </template>
          <template v-else>
            <div class="menu-user">
              <span class="account-avatar" aria-hidden="true">{{ initial }}</span>
              <span class="menu-user-name">{{ auth.user.name }}</span>
              <span class="menu-user-mail">{{ auth.user.email }}</span>
            </div>
            <div class="menu-user-actions">
              <button type="button" @click="chatFromMenu">进入会客厅</button>
              <button type="button" @click="logout">退出登录</button>
            </div>
          </template>
        </div>

        <div class="menu-foot">
          <a href="https://x.com/Muhuahua3124" target="_blank" rel="noopener" class="u-link"
            >X · @Muhuahua3124</a
          >
          <span class="muted">在代码与星光之间</span>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.nav {
  position: fixed;
  inset: 0 0 auto 0;
  z-index: 100;
  height: var(--nav-h);
  transition:
    background 0.5s var(--ease),
    border-color 0.5s var(--ease),
    backdrop-filter 0.5s var(--ease);
  border-bottom: 1px solid transparent;
}
.nav.is-scrolled {
  background: rgba(7, 10, 20, 0.62);
  backdrop-filter: blur(16px) saturate(130%);
  -webkit-backdrop-filter: blur(16px) saturate(130%);
  border-bottom-color: var(--line-soft);
}
.nav-inner {
  position: relative;
  z-index: 2;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 32px;
}

.brand {
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
  white-space: nowrap;
}
.brand-star {
  width: 13px;
  height: 13px;
  fill: var(--gold);
  transform: translateY(1px);
  transition: transform 0.8s var(--ease);
}
.brand:hover .brand-star {
  transform: translateY(1px) rotate(90deg);
}
.brand-cn {
  font-family: var(--serif);
  font-size: 22px;
  font-weight: 400;
  letter-spacing: 0.12em;
}
.brand-sub {
  font-size: 10px;
  letter-spacing: 0.24em;
  color: var(--muted);
}

.nav-links {
  display: flex;
  align-items: center;
  gap: clamp(18px, 3vw, 44px);
}
.nav-link {
  position: relative;
  display: inline-flex;
  align-items: baseline;
  gap: 7px;
  padding: 6px 0;
  font-size: 12px;
  letter-spacing: 0.14em;
  color: var(--muted);
  transition: color 0.4s var(--ease);
}
.nav-link:hover,
.nav-link.is-active {
  color: var(--paper);
}
.nav-idx {
  font-family: var(--serif);
  font-size: 10px;
  letter-spacing: 0.1em;
  color: var(--gold-soft);
  opacity: 0.75;
}
.nav-en {
  font-family: var(--serif);
  font-size: 11px;
  letter-spacing: 0.1em;
  color: var(--muted-dim);
  font-style: italic;
}
.nav-link::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 1px;
  background: var(--gold);
  transform: scaleX(0);
  transform-origin: right;
  transition: transform 0.55s var(--ease);
}
.nav-link:hover::after,
.nav-link.is-active::after {
  transform: scaleX(1);
  transform-origin: left;
}

.nav-right {
  display: flex;
  align-items: center;
  gap: 14px;
}
.nav-account {
  display: flex;
  align-items: center;
}

.account-btn {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 9px 16px;
  border: 1px solid var(--line);
  border-radius: 999px;
  font-size: 11.5px;
  letter-spacing: 0.14em;
  color: var(--paper-soft);
  transition:
    border-color 0.4s var(--ease),
    color 0.4s var(--ease),
    background 0.4s var(--ease);
}
.account-btn:hover {
  border-color: rgba(232, 194, 122, 0.45);
  background: rgba(232, 194, 122, 0.05);
  color: var(--gold);
}
.account-dot {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--gold-soft);
}
.account-en {
  font-family: var(--serif);
  font-style: italic;
  font-size: 12px;
  letter-spacing: 0.04em;
  color: var(--muted-dim);
}

.account-wrap {
  position: relative;
}
.account-chip {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 4px 12px 4px 4px;
  border: 1px solid var(--line-soft);
  border-radius: 999px;
  color: var(--paper-soft);
  transition: border-color 0.4s var(--ease), background 0.4s var(--ease);
}
.account-chip:hover {
  border-color: rgba(232, 194, 122, 0.4);
  background: rgba(232, 194, 122, 0.05);
}
.account-avatar {
  flex: none;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 1px solid var(--line);
  background: rgba(232, 194, 122, 0.05);
  font-family: var(--serif);
  font-size: 12.5px;
  color: var(--gold-soft);
}
.account-name {
  max-width: 110px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  letter-spacing: 0.08em;
}
.account-caret {
  width: 13px;
  height: 13px;
  fill: none;
  stroke: var(--muted-dim);
  stroke-width: 1.1;
  stroke-linecap: round;
  stroke-linejoin: round;
  transition: transform 0.4s var(--ease);
}
.account-chip[aria-expanded='true'] .account-caret {
  transform: rotate(180deg);
}

.account-menu {
  position: absolute;
  top: calc(100% + 10px);
  right: 0;
  z-index: 101;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 190px;
  padding: 8px;
  border: 1px solid var(--line);
  border-radius: 3px;
  background: rgba(9, 12, 24, 0.96);
  backdrop-filter: blur(18px);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.5);
}
.account-item {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 14px;
  padding: 10px 12px;
  border-radius: 2px;
  font-size: 12px;
  letter-spacing: 0.1em;
  color: var(--paper-soft);
  text-align: left;
  transition: background 0.3s var(--ease), color 0.3s var(--ease);
}
.account-item i {
  font-family: var(--serif);
  font-style: italic;
  font-size: 11px;
  color: var(--muted-dim);
}
.account-item:hover {
  background: rgba(232, 194, 122, 0.07);
  color: var(--gold);
}

.pop-enter-active,
.pop-leave-active {
  transition: opacity 0.3s var(--ease), transform 0.3s var(--ease);
}
.pop-enter-from,
.pop-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

.menu-btn {
  display: none;
  position: relative;
  width: 44px;
  height: 44px;
  margin-right: -10px;
}
.menu-btn span {
  position: absolute;
  left: 11px;
  width: 22px;
  height: 1px;
  background: var(--paper);
  transition: transform 0.5s var(--ease), opacity 0.3s;
}
.menu-btn span:first-child {
  top: 19px;
}
.menu-btn span:last-child {
  top: 25px;
}
.is-open .menu-btn span:first-child {
  transform: translateY(3px) rotate(45deg);
}
.is-open .menu-btn span:last-child {
  transform: translateY(-3px) rotate(-45deg);
}

.menu {
  position: fixed;
  inset: 0;
  z-index: 95;
  overflow-y: auto;
  background: rgba(6, 8, 15, 0.975);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
}
.menu-inner {
  min-height: 100%;
  padding-top: calc(var(--nav-h) + 40px);
  padding-bottom: 40px;
  display: flex;
  flex-direction: column;
  gap: 30px;
}
.menu nav {
  display: flex;
  flex-direction: column;
  margin-top: 4px;
}
.menu-link {
  display: flex;
  align-items: baseline;
  gap: 16px;
  padding: 16px 0;
  border-bottom: 1px solid var(--line-soft);
}
.menu-idx {
  font-family: var(--serif);
  font-size: 12px;
  color: var(--gold-soft);
  width: 24px;
}
.menu-cn {
  font-family: var(--serif);
  font-size: clamp(30px, 8vw, 48px);
  font-weight: 300;
  letter-spacing: 0.06em;
}
.menu-en {
  margin-left: auto;
  font-family: var(--serif);
  font-style: italic;
  font-size: 15px;
  color: var(--muted);
}

.menu-account {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-top: 22px;
  border-top: 1px solid var(--line-soft);
}
.menu-auth {
  display: inline-flex;
  align-items: baseline;
  gap: 12px;
  align-self: flex-start;
  font-family: var(--serif);
  font-size: 22px;
  letter-spacing: 0.08em;
  color: var(--paper);
  transition: color 0.4s var(--ease);
}
.menu-auth i {
  font-style: italic;
  font-size: 13px;
  color: var(--gold-soft);
}
.menu-auth:hover {
  color: var(--gold);
}
.menu-user {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 12px;
}
.menu-user-name {
  font-family: var(--serif);
  font-size: 20px;
  letter-spacing: 0.08em;
  color: var(--paper);
}
.menu-user-mail {
  flex-basis: 100%;
  font-size: 11px;
  letter-spacing: 0.06em;
  color: var(--muted-dim);
  word-break: break-all;
}
.menu-user-actions {
  display: flex;
  gap: 10px;
}
.menu-user-actions button {
  flex: 1;
  padding: 12px 0;
  border: 1px solid var(--line);
  border-radius: 2px;
  font-size: 11.5px;
  letter-spacing: 0.14em;
  color: var(--paper-soft);
  transition: border-color 0.4s var(--ease), color 0.4s var(--ease);
}
.menu-user-actions button:hover {
  border-color: rgba(232, 194, 122, 0.45);
  color: var(--gold);
}

.menu-foot {
  margin-top: auto;
  display: flex;
  justify-content: space-between;
  gap: 20px;
  font-size: 12px;
  letter-spacing: 0.1em;
}

.menu-enter-active,
.menu-leave-active {
  transition: opacity 0.5s var(--ease);
}
.menu-enter-from,
.menu-leave-to {
  opacity: 0;
}

@media (max-width: 1080px) {
  .nav-inner {
    gap: 20px;
  }
  .nav-links {
    gap: clamp(14px, 2vw, 26px);
  }
  .nav-en,
  .account-en {
    display: none;
  }
}

@media (max-width: 860px) {
  .nav-links,
  .nav-account {
    display: none;
  }
  .menu-btn {
    display: block;
  }
}
</style>
