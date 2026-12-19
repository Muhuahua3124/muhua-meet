<script setup>
import { inject, onBeforeUnmount, onMounted, ref } from 'vue'
import { gsap } from '../directives/motion'
import StarField from './StarField.vue'
import SplitReveal from './SplitReveal.vue'

const lenis = inject('lenis', null)
const glow = ref(null)
const orbit = ref(null)
let quickGlowX, quickGlowY, quickOrbitX, quickOrbitY

function goAbout() {
  if (lenis?.value) lenis.value.scrollTo('#about', { offset: -64, duration: 1.5 })
  else document.querySelector('#about')?.scrollIntoView({ behavior: 'smooth' })
}

function onMove(e) {
  const nx = e.clientX / window.innerWidth - 0.5
  const ny = e.clientY / window.innerHeight - 0.5
  quickGlowX?.(nx * 60)
  quickGlowY?.(ny * 44)
  quickOrbitX?.(nx * -26)
  quickOrbitY?.(ny * -18)
}

onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  quickGlowX = gsap.quickTo(glow.value, 'x', { duration: 1.6, ease: 'power3' })
  quickGlowY = gsap.quickTo(glow.value, 'y', { duration: 1.6, ease: 'power3' })
  quickOrbitX = gsap.quickTo(orbit.value, 'x', { duration: 2.0, ease: 'power3' })
  quickOrbitY = gsap.quickTo(orbit.value, 'y', { duration: 2.0, ease: 'power3' })
  window.addEventListener('pointermove', onMove, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('pointermove', onMove)
})
</script>

<template>
  <section id="top" class="hero">
    <StarField />
    <div ref="glow" class="hero-glow" aria-hidden="true"></div>

    <div class="hero-ghost" aria-hidden="true">MUHUAHUA</div>

    <div ref="orbit" class="hero-orbit" aria-hidden="true">
      <svg viewBox="0 0 600 600">
        <circle cx="300" cy="300" r="286" class="ring ring--dash" />
        <circle cx="300" cy="300" r="228" class="ring ring--thin" />
        <circle cx="300" cy="300" r="150" class="ring ring--faint" />
        <circle cx="300" cy="14" r="3.2" class="ring-dot" />
      </svg>
    </div>

    <div class="hero-rail hero-rail--left" aria-hidden="true">
      <span>MUHUA'S ROOM</span><i></i><span>EST. 2026</span>
    </div>
    <div class="hero-rail hero-rail--right" aria-hidden="true">
      <span>在代码与星光之间</span>
    </div>

    <div class="hero-inner container">
      <p v-reveal="1.15" class="hero-eyebrow">
        木花会客屋 <span class="sep">·</span> MUHUA'S ROOM
      </p>

      <h1 class="hero-title">
        <SplitReveal text="木花花" immediate :delay="0.9" :stagger="0.085" />
      </h1>

      <div class="hero-sub-wrap">
        <span v-reveal="1.3" class="hero-rule" aria-hidden="true"></span>
        <p v-reveal="1.4" class="hero-sub">
          在代码与星光之间，<br class="br-mobile" />做一个温柔的技术人。
        </p>
      </div>
    </div>

    <div class="hero-foot container">
      <dl v-reveal.immediate="1.55" class="hero-meta">
        <div>
          <dt>坐标</dt>
          <dd>第五高原</dd>
        </div>
        <div>
          <dt>此刻</dt>
          <dd>Agent · 机器人 · 物联网</dd>
        </div>
      </dl>

      <a v-reveal.immediate="1.6" href="#about" class="scroll-cue" @click.prevent="goAbout">
        <span class="cue-line" aria-hidden="true"><i></i></span>
        <span>往下走一点</span>
      </a>
    </div>
  </section>
</template>

<style scoped>
.hero {
  position: relative;
  min-height: 100svh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  overflow: hidden;
  padding: calc(var(--nav-h) + 40px) 0 40px;
}

.hero::after {
  content: '';
  position: absolute;
  inset: 0;
  background:
    radial-gradient(70% 55% at 50% 42%, rgba(7, 10, 20, 0) 0%, rgba(7, 10, 20, 0.55) 100%),
    linear-gradient(to bottom, rgba(7, 10, 20, 0.35), rgba(7, 10, 20, 0) 30%, rgba(7, 10, 20, 0.85));
  pointer-events: none;
}

.hero-glow {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 900px;
  height: 900px;
  margin: -450px 0 0 -450px;
  border-radius: 50%;
  background: radial-gradient(
    circle,
    rgba(127, 216, 203, 0.14) 0%,
    rgba(139, 123, 247, 0.1) 38%,
    transparent 68%
  );
  filter: blur(20px);
  mix-blend-mode: screen;
  pointer-events: none;
}

.hero-ghost {
  position: absolute;
  inset: 50% 0 auto 0;
  transform: translateY(-50%);
  text-align: center;
  font-family: var(--serif);
  font-size: clamp(100px, 21vw, 330px);
  font-weight: 300;
  letter-spacing: 0.18em;
  color: rgba(239, 233, 221, 0.026);
  white-space: nowrap;
  pointer-events: none;
  user-select: none;
}

.hero-orbit {
  position: absolute;
  top: 50%;
  right: max(-14vw, -190px);
  width: min(52vw, 680px);
  aspect-ratio: 1;
  transform: translateY(-50%);
  opacity: 0.5;
  pointer-events: none;
  animation: orbit-spin 140s linear infinite;
}
.hero-orbit svg {
  width: 100%;
  height: 100%;
  fill: none;
}
.ring {
  stroke: rgba(232, 194, 122, 0.35);
}
.ring--dash {
  stroke-dasharray: 1 13;
  stroke-linecap: round;
}
.ring--thin {
  stroke: rgba(239, 233, 221, 0.1);
}
.ring--faint {
  stroke: rgba(127, 216, 203, 0.12);
  stroke-dasharray: 2 22;
}
.ring-dot {
  fill: rgba(232, 194, 122, 0.85);
}
@keyframes orbit-spin {
  to {
    rotate: 360deg;
  }
}

.hero-rail {
  position: absolute;
  top: 50%;
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: 9px;
  letter-spacing: 0.3em;
  text-transform: uppercase;
  color: var(--muted-dim);
  white-space: nowrap;
  pointer-events: none;
}
.hero-rail--left {
  left: 22px;
  transform: translateY(-50%) rotate(180deg);
  writing-mode: vertical-rl;
}
.hero-rail--left i {
  width: 1px;
  height: 46px;
  background: var(--line);
}
.hero-rail--right {
  right: 22px;
  transform: translateY(-50%);
  writing-mode: vertical-rl;
}

.hero-inner {
  position: relative;
  z-index: 2;
  margin-top: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.hero-eyebrow {
  font-size: 11px;
  letter-spacing: 0.34em;
  color: var(--muted);
  text-transform: uppercase;
}
.hero-eyebrow .sep {
  margin: 0 0.35em;
  color: var(--gold-soft);
}

.hero-title {
  margin: 24px 0 8px;
  font-family: var(--serif);
  font-size: clamp(96px, 17.5vw, 248px);
  font-weight: 300;
  line-height: 0.98;
  letter-spacing: 0.04em;
  text-shadow: 0 0 90px rgba(232, 194, 122, 0.12);
}
.hero-title :deep(.st-wrap) {
  padding-bottom: 0.08em;
  margin-bottom: -0.08em;
}

.hero-sub-wrap {
  display: flex;
  align-items: center;
  gap: 22px;
  margin-top: 18px;
}
.hero-rule {
  width: clamp(32px, 5vw, 64px);
  height: 1px;
  background: linear-gradient(to right, transparent, var(--gold-soft));
}
.hero-sub {
  font-family: var(--serif);
  font-size: clamp(17px, 1.55vw, 22px);
  font-weight: 300;
  letter-spacing: 0.12em;
  line-height: 1.85;
  color: var(--paper-soft);
}
.br-mobile {
  display: none;
}

.hero-foot {
  position: relative;
  z-index: 2;
  margin-top: auto;
  padding-top: clamp(48px, 9vh, 110px);
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 40px;
}

.hero-meta {
  display: flex;
  gap: clamp(28px, 4vw, 64px);
}
.hero-meta div {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.hero-meta dt {
  font-size: 9px;
  letter-spacing: 0.28em;
  color: var(--muted-dim);
  text-transform: uppercase;
}
.hero-meta dd {
  font-family: var(--serif);
  font-size: 15px;
  letter-spacing: 0.08em;
  color: var(--paper-soft);
}

.scroll-cue {
  display: inline-flex;
  align-items: center;
  gap: 14px;
  font-size: 10px;
  letter-spacing: 0.26em;
  color: var(--muted);
  transition: color 0.4s var(--ease);
}
.scroll-cue:hover {
  color: var(--paper);
}
.cue-line {
  position: relative;
  width: 1px;
  height: 56px;
  background: var(--line);
  overflow: hidden;
}
.cue-line i {
  position: absolute;
  left: 0;
  top: -18px;
  width: 1px;
  height: 18px;
  background: var(--gold);
  animation: cue-drop 2.6s var(--ease) infinite;
}
@keyframes cue-drop {
  0% {
    top: -18px;
    opacity: 0;
  }
  25% {
    opacity: 1;
  }
  75% {
    top: 56px;
    opacity: 1;
  }
  100% {
    top: 56px;
    opacity: 0;
  }
}

@media (max-width: 1100px) {
  .hero-rail,
  .hero-orbit {
    display: none;
  }
}

@media (max-width: 720px) {
  .hero {
    padding-top: calc(var(--nav-h) + 56px);
  }
  .hero-sub-wrap {
    flex-direction: column;
    gap: 16px;
  }
  .hero-rule {
    width: 40px;
    background: var(--line);
  }
  .hero-sub {
    font-size: 15px;
    line-height: 1.9;
  }
  .br-mobile {
    display: block;
  }
  .hero-foot {
    flex-direction: column;
    align-items: flex-start;
    gap: 28px;
    padding-top: 56px;
  }
  .hero-meta {
    gap: 28px;
  }
  .scroll-cue {
    gap: 10px;
  }
  .cue-line {
    height: 40px;
  }
}
</style>
