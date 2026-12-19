<script setup>
import { onBeforeUnmount, onMounted } from 'vue'
import SectionHead from './SectionHead.vue'
import SplitReveal from './SplitReveal.vue'
import starImg from '../assets/art/star-rhone.jpg'
import sunriseImg from '../assets/art/sunrise.jpg'
import gemImg from '../assets/art/gem.jpg'
import almondImg from '../assets/art/almond.jpg'

const works = [
  {
    cls: 'a-1',
    no: 'i',
    title: '罗纳河上的星夜',
    en: 'Starry Night Over the Rhône',
    meta: '梵高 · 1888',
    note: '星星不是光点，是燃烧的句号。',
    img: starImg,
    alt: '深蓝色的夜空与水面，金色星光倒映在河上',
  },
  {
    cls: 'a-2',
    no: 'ii',
    title: '日出 · 印象',
    en: 'Impression, Sunrise',
    meta: '莫奈 · 1872',
    note: '世界醒来时，颜色先于形状。',
    img: sunriseImg,
    alt: '灰蓝色的海面上一轮橙色的日出，倒影被水波揉碎',
  },
  {
    cls: 'a-3',
    no: 'iii',
    title: '硅酸盐',
    en: 'Tanzanite · Silicate',
    meta: '坦桑石 · 矿物',
    note: '地壳里长出来的光。我喜欢一切会折光的东西。',
    img: gemImg,
    alt: '黑色背景上，一块蓝紫色的坦桑石晶体和一颗切面宝石',
  },
  {
    cls: 'a-4',
    no: 'iv',
    title: '盛开的杏花',
    en: 'Almond Blossom',
    meta: '梵高 · 1890',
    note: '画给刚出生的侄子——一树先于春天开放的花。',
    img: almondImg,
    alt: '青蓝色背景上，一树白色杏花正在开放',
  },
]

let io

onMounted(() => {
  io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in')
          io.unobserve(entry.target)
        }
      }
    },
    { threshold: 0.18 },
  )
  document.querySelectorAll('.aes-item').forEach((el) => io.observe(el))
})

onBeforeUnmount(() => io?.disconnect())
</script>

<template>
  <section id="aesthetic" class="section aesthetic">
    <div class="container">
      <SectionHead index="03" zh="审美" en="Aesthetic" note="Quiet luminosity" />

      <div class="aes-intro">
        <p v-reveal class="aes-lead">
          <SplitReveal tag="span" mode="scrub" text="如果技术是我的手，审美就是我的眼睛。" />
        </p>
        <p v-reveal="0.1" class="aes-sub">
          我不喜欢把页面做得吵。好的动效应该像呼吸——你注意到它的时候，它已经把你带到了另一个地方。
        </p>
      </div>

      <div class="aes-grid">
        <figure v-for="item in works" :key="item.title" class="aes-item" :class="item.cls">
          <div class="a-frame">
            <div v-parallax="{ from: 26, to: -26 }" class="a-img">
              <img :src="item.img" :alt="item.alt" loading="lazy" />
            </div>
            <span class="a-no">{{ item.no }}</span>
          </div>
          <figcaption class="a-cap">
            <div class="a-cap-row">
              <h3>{{ item.title }}</h3>
              <span class="a-en">{{ item.en }}</span>
            </div>
            <div class="a-cap-row a-cap-row--bottom">
              <p>{{ item.note }}</p>
              <span class="a-meta">{{ item.meta }}</span>
            </div>
          </figcaption>
        </figure>
      </div>

      <p v-reveal class="aes-note">
        图像来自 Wikimedia Commons：梵高、莫奈的作品为公有领域；坦桑石摄影 © Didier Descouens，CC BY 3.0。
      </p>
    </div>

    <div class="marquee" aria-hidden="true">
      <div class="marquee-track">
        <span>星夜 <i>·</i> 日出 <i>·</i> 硅酸盐 <i>·</i> 杏花 <i>·</i> 光 <i>·</i></span>
        <span>星夜 <i>·</i> 日出 <i>·</i> 硅酸盐 <i>·</i> 杏花 <i>·</i> 光 <i>·</i></span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.aesthetic {
  border-top: 1px solid var(--line-soft);
  overflow: hidden;
}

.aes-intro {
  display: block;
  padding: clamp(44px, 6vw, 76px) 0 clamp(56px, 8vw, 96px);
}
.aes-lead {
  font-family: var(--serif);
  font-size: clamp(30px, 3.9vw, 54px);
  font-weight: 300;
  line-height: 1.5;
  letter-spacing: 0.03em;
  max-width: 24em;
}
.aes-sub {
  margin: clamp(22px, 3vw, 34px) 0 0 auto;
  max-width: 30em;
  text-align: right;
  font-size: 13.5px;
  line-height: 2;
  color: var(--muted);
  padding-bottom: 8px;
}

.aes-grid {
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: clamp(20px, 3vw, 40px);
  align-items: start;
}
.aes-item {
  margin: 0;
}
.a-1 {
  grid-column: 1 / 8;
}
.a-2 {
  grid-column: 8 / 13;
  margin-top: clamp(48px, 9vw, 128px);
}
.a-3 {
  grid-column: 2 / 7;
  margin-top: clamp(48px, 7vw, 100px);
}
.a-4 {
  grid-column: 7 / 13;
  margin-top: clamp(16px, 4vw, 56px);
}

.a-frame {
  position: relative;
  overflow: hidden;
  background: #0a0e1b;
  clip-path: inset(0 0 100% 0);
  transition: clip-path 1.5s var(--ease);
}
.a-frame.is-in,
.aes-item.is-in .a-frame {
  clip-path: inset(0 0 0 0);
}
.a-frame::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 1;
  box-shadow: inset 0 0 0 1px rgba(239, 233, 221, 0.12);
  pointer-events: none;
}
.a-1 .a-frame,
.a-2 .a-frame {
  aspect-ratio: 4 / 3;
}
.a-3 .a-frame {
  aspect-ratio: 4 / 3;
}
.a-4 .a-frame {
  aspect-ratio: 4 / 3;
}
.a-img {
  position: absolute;
  inset: -6% 0;
  will-change: transform;
}
.a-img img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transform: scale(1.1);
  transition: transform 2s var(--ease);
}
.aes-item.is-in .a-img img {
  transform: scale(1.01);
}
.aes-item:hover .a-img img {
  transform: scale(1.035);
}
.a-no {
  position: absolute;
  left: 16px;
  top: 14px;
  z-index: 2;
  font-family: var(--serif);
  font-style: italic;
  font-size: 12px;
  letter-spacing: 0.1em;
  color: rgba(239, 233, 221, 0.75);
  mix-blend-mode: difference;
}

.a-cap {
  padding-top: 14px;
}
.a-cap-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
}
.a-cap h3 {
  font-family: var(--serif);
  font-size: clamp(17px, 1.5vw, 21px);
  font-weight: 400;
  letter-spacing: 0.08em;
}
.a-en {
  font-family: var(--serif);
  font-style: italic;
  font-size: 12px;
  color: var(--muted-dim);
  text-align: right;
}
.a-cap-row--bottom {
  margin-top: 7px;
  align-items: flex-start;
}
.a-cap p {
  font-size: 12.5px;
  line-height: 1.85;
  color: var(--muted);
  max-width: 26em;
}
.a-meta {
  font-size: 9.5px;
  letter-spacing: 0.16em;
  color: var(--muted-dim);
  white-space: nowrap;
  padding-top: 3px;
}

.aes-note {
  margin-top: clamp(60px, 8vw, 100px);
  padding-top: 20px;
  border-top: 1px solid var(--line-soft);
  font-family: var(--serif);
  font-style: italic;
  font-size: 13px;
  letter-spacing: 0.06em;
  color: var(--muted);
}

.marquee {
  margin-top: clamp(64px, 9vw, 120px);
  border-top: 1px solid var(--line-soft);
  border-bottom: 1px solid var(--line-soft);
  overflow: hidden;
  padding: 18px 0;
}
.marquee-track {
  display: flex;
  width: max-content;
  animation: marquee 38s linear infinite;
}
.marquee-track span {
  font-family: var(--serif);
  font-size: clamp(18px, 2vw, 26px);
  font-weight: 300;
  letter-spacing: 0.28em;
  color: rgba(239, 233, 221, 0.28);
  padding-right: 1.2em;
  white-space: nowrap;
}
.marquee-track i {
  font-style: normal;
  color: var(--gold-soft);
  opacity: 0.55;
  padding: 0 0.35em;
}
@keyframes marquee {
  to {
    transform: translateX(-50%);
  }
}

@media (max-width: 900px) {
  .aes-sub {
    text-align: left;
    margin-left: 0;
    max-width: 36em;
  }
  .a-1,
  .a-3 {
    grid-column: 1 / 8;
  }
  .a-2,
  .a-4 {
    grid-column: 6 / 13;
  }
  .a-2,
  .a-3,
  .a-4 {
    margin-top: 0;
  }
  .a-cap-row {
    flex-direction: column;
    gap: 4px;
  }
  .a-en {
    text-align: left;
  }
}

@media (max-width: 640px) {
  .aes-grid {
    display: flex;
    flex-direction: column;
    gap: 44px;
  }
  .a-1 .a-frame,
  .a-2 .a-frame,
  .a-3 .a-frame,
  .a-4 .a-frame {
    aspect-ratio: 4 / 3;
  }
  .a-1,
  .a-2,
  .a-3,
  .a-4 {
    width: 100%;
  }
  .a-2,
  .a-2 .a-frame,
  .a-3 {
    width: 88%;
    margin-left: auto;
  }
}
</style>
