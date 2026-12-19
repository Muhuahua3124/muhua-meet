<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { gsap } from '../directives/motion'

const dot = ref(null)
const ring = ref(null)
const glow = ref(null)

let raf = 0
let enabled = false
let visible = false
let mouse = { x: -100, y: -100 }
let ringPos = { x: -100, y: -100 }
let glowPos = { x: -100, y: -100 }
let hover = false

function onMove(e) {
  mouse.x = e.clientX
  mouse.y = e.clientY
  if (!visible) {
    visible = true
    ringPos = { ...mouse }
    glowPos = { ...mouse }
    gsap.to([dot.value, ring.value, glow.value], { autoAlpha: 1, duration: 0.4 })
  }
  const target = e.target instanceof Element ? e.target.closest('a, button, [data-cursor]') : null
  const next = !!target
  if (next !== hover) {
    hover = next
    gsap.to(ring.value, {
      scale: next ? 1.9 : 1,
      borderColor: next ? 'rgba(232,194,122,0.95)' : 'rgba(232,194,122,0.45)',
      duration: 0.45,
      ease: 'expo.out',
    })
    gsap.to(dot.value, { scale: next ? 0.4 : 1, duration: 0.45, ease: 'expo.out' })
  }
}

function onLeave() {
  if (!visible) return
  visible = false
  gsap.to([dot.value, ring.value, glow.value], { autoAlpha: 0, duration: 0.3 })
}

function onDown() {
  gsap.to(ring.value, { scale: hover ? 1.5 : 0.8, duration: 0.25 })
}
function onUp() {
  gsap.to(ring.value, { scale: hover ? 1.9 : 1, duration: 0.35, ease: 'expo.out' })
}

function tick() {
  ringPos.x += (mouse.x - ringPos.x) * 0.16
  ringPos.y += (mouse.y - ringPos.y) * 0.16
  glowPos.x += (mouse.x - glowPos.x) * 0.055
  glowPos.y += (mouse.y - glowPos.y) * 0.055

  if (dot.value) dot.value.style.transform = `translate3d(${mouse.x}px, ${mouse.y}px, 0) translate(-50%, -50%)`
  if (ring.value) ring.value.style.transform = `translate3d(${ringPos.x}px, ${ringPos.y}px, 0) translate(-50%, -50%)`
  if (glow.value) glow.value.style.transform = `translate3d(${glowPos.x}px, ${glowPos.y}px, 0) translate(-50%, -50%)`

  raf = requestAnimationFrame(tick)
}

onMounted(() => {
  const fine = window.matchMedia('(pointer: fine)').matches
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!fine || reduced) return
  enabled = true
  document.body.classList.add('has-custom-cursor')
  gsap.set([dot.value, ring.value, glow.value], { autoAlpha: 0 })
  window.addEventListener('pointermove', onMove, { passive: true })
  document.addEventListener('pointerleave', onLeave)
  window.addEventListener('pointerdown', onDown)
  window.addEventListener('pointerup', onUp)
  raf = requestAnimationFrame(tick)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  if (!enabled) return
  document.body.classList.remove('has-custom-cursor')
  window.removeEventListener('pointermove', onMove)
  document.removeEventListener('pointerleave', onLeave)
  window.removeEventListener('pointerdown', onDown)
  window.removeEventListener('pointerup', onUp)
})
</script>

<template>
  <div class="cursor" aria-hidden="true">
    <div ref="glow" class="cursor-glow"></div>
    <div ref="ring" class="cursor-ring"></div>
    <div ref="dot" class="cursor-dot"></div>
  </div>
</template>

<style scoped>
.cursor {
  position: fixed;
  inset: 0;
  z-index: 120;
  pointer-events: none;
}
@media (pointer: coarse) {
  .cursor {
    display: none;
  }
}
.cursor-dot {
  position: absolute;
  top: 0;
  left: 0;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--gold);
  box-shadow: 0 0 12px rgba(232, 194, 122, 0.9);
  will-change: transform;
}
.cursor-ring {
  position: absolute;
  top: 0;
  left: 0;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  border: 1px solid rgba(232, 194, 122, 0.45);
  will-change: transform;
}
.cursor-glow {
  position: absolute;
  top: 0;
  left: 0;
  width: 560px;
  height: 560px;
  border-radius: 50%;
  background: radial-gradient(
    circle,
    rgba(127, 216, 203, 0.1) 0%,
    rgba(127, 216, 203, 0.05) 32%,
    rgba(139, 123, 247, 0.03) 55%,
    transparent 70%
  );
  mix-blend-mode: screen;
  will-change: transform;
}
</style>
