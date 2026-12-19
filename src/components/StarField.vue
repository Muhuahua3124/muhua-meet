<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue'

const canvas = ref(null)
let raf = 0
let ctx
let stars = []
let shooting = null
let w = 0
let h = 0
let dpr = 1
let pointer = { x: 0, y: 0, tx: 0, ty: 0 }
let last = 0
let nextShoot = 4000
let running = true
let ro

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

function resize() {
  const el = canvas.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  dpr = Math.min(window.devicePixelRatio || 1, 2)
  w = rect.width
  h = rect.height
  el.width = Math.round(w * dpr)
  el.height = Math.round(h * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  const count = Math.round(Math.min(230, Math.max(90, (w * h) / 9000)))
  stars = Array.from({ length: count }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    z: 0.25 + Math.random() * 0.75,
    r: Math.random() * 1.15 + 0.25,
    a: Math.random() * 0.55 + 0.25,
    tw: Math.random() * Math.PI * 2,
    ts: 0.0003 + Math.random() * 0.0009,
    drift: 0.008 + Math.random() * 0.03,
    warm: Math.random() > 0.72,
  }))
}

function draw(now) {
  ctx.clearRect(0, 0, w, h)

  pointer.x += (pointer.tx - pointer.x) * 0.045
  pointer.y += (pointer.ty - pointer.y) * 0.045

  for (const s of stars) {
    s.tw += s.ts * 16
    if (running) {
      s.y -= s.drift
      if (s.y < -4) {
        s.y = h + 4
        s.x = Math.random() * w
      }
    }
    const alpha = s.a * (0.55 + 0.45 * Math.sin(s.tw))
    const px = s.x + pointer.x * 26 * s.z
    const py = s.y + pointer.y * 18 * s.z
    const radius = s.r * (0.6 + s.z * 0.8)
    const color = s.warm ? '232, 194, 122' : '190, 226, 235'

    if (s.z > 0.78 || s.warm) {
      const g = ctx.createRadialGradient(px, py, 0, px, py, radius * 7)
      g.addColorStop(0, `rgba(${color}, ${alpha * 0.75})`)
      g.addColorStop(0.35, `rgba(${color}, ${alpha * 0.16})`)
      g.addColorStop(1, `rgba(${color}, 0)`)
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(px, py, radius * 7, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.fillStyle = `rgba(${color}, ${alpha})`
    ctx.beginPath()
    ctx.arc(px, py, radius, 0, Math.PI * 2)
    ctx.fill()
  }

  // shooting star
  if (running && now > nextShoot) {
    shooting = {
      x: Math.random() * w * 0.7 + w * 0.15,
      y: Math.random() * h * 0.35,
      vx: 3.2 + Math.random() * 2.4,
      vy: 1.1 + Math.random() * 0.8,
      life: 1,
    }
    nextShoot = now + 7000 + Math.random() * 9000
  }
  if (shooting) {
    const s = shooting
    const len = 130
    const norm = Math.hypot(s.vx, s.vy)
    const gx = s.x - (s.vx / norm) * len
    const gy = s.y - (s.vy / norm) * len
    const grad = ctx.createLinearGradient(s.x, s.y, gx, gy)
    grad.addColorStop(0, `rgba(255, 244, 220, ${0.85 * s.life})`)
    grad.addColorStop(1, 'rgba(255, 244, 220, 0)')
    ctx.strokeStyle = grad
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.moveTo(s.x, s.y)
    ctx.lineTo(gx, gy)
    ctx.stroke()
    s.x += s.vx
    s.y += s.vy
    s.life -= 0.012
    if (s.life <= 0 || s.x > w + 60 || s.y > h + 60) shooting = null
  }

  raf = requestAnimationFrame(draw)
}

function onMove(e) {
  pointer.tx = e.clientX / window.innerWidth - 0.5
  pointer.ty = e.clientY / window.innerHeight - 0.5
}

function onVisibility() {
  running = !document.hidden
  if (running) nextShoot = performance.now() + 2500
}

onMounted(() => {
  const el = canvas.value
  ctx = el.getContext('2d')
  resize()
  ro = new ResizeObserver(() => {
    resize()
    if (reduced) draw(performance.now())
  })
  ro.observe(el)
  window.addEventListener('pointermove', onMove, { passive: true })
  document.addEventListener('visibilitychange', onVisibility)

  if (reduced) {
    nextShoot = Infinity
    draw(0)
    cancelAnimationFrame(raf)
  } else {
    raf = requestAnimationFrame(draw)
  }
})

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  ro?.disconnect()
  window.removeEventListener('pointermove', onMove)
  document.removeEventListener('visibilitychange', onVisibility)
})
</script>

<template>
  <canvas ref="canvas" class="starfield" aria-hidden="true"></canvas>
</template>

<style scoped>
.starfield {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  pointer-events: none;
}
</style>
