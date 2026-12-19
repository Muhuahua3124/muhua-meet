<script setup>
import { onBeforeUnmount, onMounted, provide, ref, shallowRef } from 'vue'
import Lenis from 'lenis'
import { gsap, ScrollTrigger } from './directives/motion'
import CursorGlow from './components/CursorGlow.vue'
import SiteNav from './components/SiteNav.vue'
import HeroSection from './components/HeroSection.vue'
import AboutSection from './components/AboutSection.vue'
import LikesSection from './components/LikesSection.vue'
import AestheticSection from './components/AestheticSection.vue'
import ContactSection from './components/ContactSection.vue'
import AuthDialog from './components/AuthDialog.vue'
import ChatRoom from './components/ChatRoom.vue'
import { initAuth } from './lib/auth.js'
import { registerLenis, ui } from './lib/ui.js'

const prefersReduced =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const skipIntro =
  typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('nointro')
const noLenis =
  typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('nolenis')

const lenis = shallowRef(null)
provide('lenis', lenis)

const introDone = ref(prefersReduced || skipIntro)
const progress = ref(null)
let introTimer
let tickerFn
let onLoad

onMounted(() => {
  registerLenis(lenis)
  initAuth()

  if (!prefersReduced && !skipIntro) {
    document.documentElement.style.overflow = 'hidden'
    introTimer = window.setTimeout(() => {
      introDone.value = true
      if (!ui.authOpen && !ui.chatOpen) document.documentElement.style.overflow = ''
    }, 1450)
  }

  if (!prefersReduced && !noLenis) {
    lenis.value = new Lenis({
      lerp: 0.085,
      wheelMultiplier: 1,
      touchMultiplier: 1.4,
      smoothWheel: true,
    })

    lenis.value.on('scroll', ({ scroll, limit }) => {
      ScrollTrigger.update()
      if (progress.value) {
        const p = limit > 0 ? Math.min(1, scroll / limit) : 0
        progress.value.style.transform = `scaleX(${p})`
      }
    })

    tickerFn = (time) => lenis.value?.raf(time * 1000)
    gsap.ticker.add(tickerFn)
    gsap.ticker.lagSmoothing(0)

    ScrollTrigger.config({ ignoreMobileResize: true })
  }

  const refresh = () => ScrollTrigger.refresh()
  onLoad = () => {
    refresh()
    window.removeEventListener('load', onLoad)
  }
  window.addEventListener('load', onLoad)
  document.fonts?.ready.then(refresh)
  setTimeout(refresh, 600)
})

onBeforeUnmount(() => {
  clearTimeout(introTimer)
  if (tickerFn) gsap.ticker.remove(tickerFn)
  if (onLoad) window.removeEventListener('load', onLoad)
  lenis.value?.destroy()
  document.documentElement.style.overflow = ''
})
</script>

<template>
  <a class="skip-link" href="#main">跳到主要内容</a>

  <div class="grain" aria-hidden="true"></div>
  <div ref="progress" class="progress" aria-hidden="true"></div>

  <CursorGlow />
  <SiteNav />

  <main id="main">
    <HeroSection />
    <AboutSection />
    <LikesSection />
    <AestheticSection />
    <ContactSection />
  </main>

  <AuthDialog />
  <ChatRoom v-if="ui.chatOpen" />

  <div class="intro" :class="{ 'is-done': introDone }" aria-hidden="true">
    <div class="intro-inner">
      <span class="intro-mark">木</span>
      <span class="intro-line"><i></i></span>
      <span class="intro-sub">木花会客屋 · MUHUA'S ROOM</span>
    </div>
  </div>
</template>

<style scoped>
.progress {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 110;
  width: 100%;
  height: 1px;
  transform: scaleX(0);
  transform-origin: left;
  background: linear-gradient(90deg, var(--gold), var(--mint) 55%, var(--violet));
  box-shadow: 0 0 12px rgba(232, 194, 122, 0.5);
  pointer-events: none;
}

.intro {
  position: fixed;
  inset: 0;
  z-index: 150;
  display: grid;
  place-items: center;
  background: #06080f;
  transition: transform 1.15s cubic-bezier(0.76, 0, 0.24, 1) 0.08s;
}
.intro.is-done {
  transform: translateY(-101%);
  pointer-events: none;
}
.intro-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 22px;
}
.intro-mark {
  font-family: var(--serif);
  font-size: clamp(56px, 7vw, 84px);
  font-weight: 300;
  color: var(--gold);
  letter-spacing: 0.1em;
  text-shadow: 0 0 60px rgba(232, 194, 122, 0.35);
}
.intro-line {
  display: block;
  width: 168px;
  height: 1px;
  background: rgba(239, 233, 221, 0.12);
  overflow: hidden;
}
.intro-line i {
  display: block;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, var(--gold), transparent);
  transform-origin: left;
  animation: intro-fill 1.25s var(--ease) forwards;
}
.intro-sub {
  font-size: 9px;
  letter-spacing: 0.32em;
  color: var(--muted-dim);
  text-transform: uppercase;
}
@keyframes intro-fill {
  from {
    transform: scaleX(0);
  }
  to {
    transform: scaleX(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .intro {
    display: none;
  }
}
</style>
