<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { gsap, ScrollTrigger } from '../directives/motion'

defineProps({
  index: { type: String, default: '01' },
  zh: { type: String, required: true },
  en: { type: String, required: true },
  note: { type: String, default: '' },
})

const line = ref(null)
let st

onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  gsap.set(line.value, { scaleX: 0 })
  st = ScrollTrigger.create({
    trigger: line.value,
    start: 'top 92%',
    once: true,
    onEnter: () =>
      gsap.to(line.value, { scaleX: 1, duration: 1.6, ease: 'expo.out', delay: 0.1 }),
  })
})

onBeforeUnmount(() => st?.kill())
</script>

<template>
  <div class="section-head">
    <span class="head-idx">{{ index }}</span>
    <h2 class="head-zh">{{ zh }}</h2>
    <span class="head-en">{{ en }}</span>
    <span ref="line" class="head-line" aria-hidden="true"></span>
    <span v-if="note" class="head-note">{{ note }}</span>
  </div>
</template>

<style scoped>
.section-head {
  display: flex;
  align-items: baseline;
  gap: 18px;
  padding-bottom: 26px;
  border-bottom: 1px solid var(--line-soft);
}
.head-idx {
  font-family: var(--serif);
  font-size: 12px;
  letter-spacing: 0.12em;
  color: var(--gold-soft);
}
.head-zh {
  font-family: var(--serif);
  font-size: clamp(20px, 2vw, 26px);
  font-weight: 400;
  letter-spacing: 0.14em;
}
.head-en {
  font-family: var(--serif);
  font-style: italic;
  font-size: 13px;
  letter-spacing: 0.16em;
  color: var(--muted);
}
.head-line {
  flex: 1;
  height: 1px;
  min-width: 24px;
  background: linear-gradient(to right, var(--line), transparent);
  transform-origin: left;
}
.head-note {
  font-size: 10px;
  letter-spacing: 0.2em;
  color: var(--muted-dim);
  text-transform: uppercase;
}

@media (max-width: 640px) {
  .head-note {
    display: none;
  }
  .head-en {
    display: none;
  }
}
</style>
