import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const reduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * v-reveal            fade + rise once it enters the viewport
 * v-reveal="0.2"      optional delay in seconds
 * v-reveal="{ y: 60 }"
 */
export const reveal = {
  mounted(el, binding) {
    if (reduced()) return
    const opts = typeof binding.value === 'number' ? { delay: binding.value } : binding.value || {}
    const { y = 34, delay = 0, duration = 1.15 } = opts

    gsap.set(el, { opacity: 0, y })

    const play = () =>
      gsap.to(el, { opacity: 1, y: 0, duration, delay, ease: 'expo.out', overwrite: true })

    if (binding.modifiers?.immediate) {
      play()
      return
    }

    const rect = el.getBoundingClientRect()
    if (rect.top < window.innerHeight * 0.92) {
      play()
      return
    }

    el._revealST = ScrollTrigger.create({
      trigger: el,
      start: 'top 88%',
      once: true,
      onEnter: play,
    })
  },
  unmounted(el) {
    el._revealST?.kill()
  },
}

/**
 * v-parallax            gentle vertical parallax on scroll
 * v-parallax="{ from: 60, to: -60 }"
 */
export const parallax = {
  mounted(el, binding) {
    if (reduced()) return
    const { from = 50, to = -50, scrub = 1.2 } = binding.value || {}

    el._parallaxST = ScrollTrigger.create({
      trigger: el.parentElement || el,
      start: 'top bottom',
      end: 'bottom top',
      scrub,
      onUpdate(self) {
        gsap.set(el, { y: gsap.utils.mapRange(0, 1, from, to, self.progress) })
      },
    })
  },
  unmounted(el) {
    el._parallaxST?.kill()
  },
}

export { gsap, ScrollTrigger }
