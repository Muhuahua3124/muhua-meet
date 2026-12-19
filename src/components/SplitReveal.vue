<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { gsap, ScrollTrigger } from '../directives/motion'

const props = defineProps({
  text: { type: String, required: true },
  tag: { type: String, default: 'span' },
  mode: { type: String, default: 'mask' }, // mask | scrub | fade
  delay: { type: Number, default: 0 },
  stagger: { type: Number, default: 0.035 },
  immediate: { type: Boolean, default: false },
})

const root = ref(null)
const lines = props.text.split('\n').map((line) => ({
  chars: Array.from(line).map((ch) => (ch === ' ' ? '\u00A0' : ch)),
}))

let ctx

onMounted(() => {
  const el = root.value
  if (!el) return
  const chars = el.querySelectorAll('.st-char')
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced) return

  if (props.mode === 'scrub') {
    gsap.fromTo(
      chars,
      { opacity: 0.12 },
      {
        opacity: 1,
        stagger: 0.08,
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start: 'top 82%',
          end: 'bottom 58%',
          scrub: 0.6,
        },
      },
    )
    return
  }

  gsap.set(chars, { yPercent: 118, opacity: 0 })

  const play = () =>
    gsap.to(chars, {
      yPercent: 0,
      opacity: 1,
      duration: 1.25,
      delay: props.delay,
      stagger: props.stagger,
      ease: 'expo.out',
    })

  if (props.immediate) {
    play()
    return
  }

  ctx = ScrollTrigger.create({
    trigger: el,
    start: 'top 86%',
    once: true,
    onEnter: play,
  })
})

onBeforeUnmount(() => {
  ctx?.kill()
  gsap.killTweensOf(root.value?.querySelectorAll('.st-char') || [])
})
</script>

<template>
  <component :is="tag" ref="root" class="split" :aria-label="text">
    <span v-for="(line, li) in lines" :key="li" class="st-line" aria-hidden="true">
      <span v-for="(ch, ci) in line.chars" :key="ci" class="st-wrap"
        ><span class="st-char">{{ ch }}</span></span
      >
    </span>
  </component>
</template>
