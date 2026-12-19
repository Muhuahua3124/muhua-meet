<script setup>
import SectionHead from './SectionHead.vue'
import SplitReveal from './SplitReveal.vue'
import windowImg from '../assets/art/window.jpg'

const threads = [
  {
    year: '2023',
    tag: 'Lua',
    title: '起点 · 一张《饥荒》Mod',
    text: '大一那年，我第一次让想法在别人的世界里跑起来。Lua 很小，但那是我第一次觉得，代码可以造出一个能走进去的地方。',
  },
  {
    year: '2024 — 2025',
    tag: 'Robot',
    title: '走过 · 机械臂与双目相机',
    text: '运动规划、避障、深度估计、抓取定位。那是我第一次认真理解「看见」和「够到」之间有多远。',
  },
  {
    year: '现在',
    tag: 'Agent',
    title: '现在 · Agent 与工具',
    text: '我相信 agent 会接入万物：不替人做主，而是把细微的需求接住。用 Python、Vue、Flask、Django，把模型、工具和人连起来。',
  },
]
</script>

<template>
  <section id="about" class="section about">
    <div class="container">
      <SectionHead index="01" zh="关于" en="About" note="A quiet room" />

      <p class="about-lead">
        <SplitReveal
          tag="span"
          mode="scrub"
          text="我是木花花，一个住在代码与星光之间的人。"
        />
      </p>

      <div class="about-grid">
        <aside class="about-aside">
          <dl v-reveal class="facts">
            <div>
              <dt>身份</dt>
              <dd>MtF</dd>
            </div>
            <div>
              <dt>坐标</dt>
              <dd>第五高原</dd>
            </div>
            <div>
              <dt>MBTI</dt>
              <dd>INFP-T</dd>
            </div>
            <div>
              <dt>此刻</dt>
              <dd>做 Agent，也学好好生活</dd>
            </div>
          </dl>

          <figure v-reveal="0.1" class="aside-figure">
            <div class="aside-img">
              <img v-parallax="{ from: 24, to: -24 }" :src="windowImg" alt="夜色里的一扇拱窗" />
            </div>
            <figcaption>
              <span>夜里的窗</span>
              <span class="cap-en">a window for myself</span>
            </figcaption>
          </figure>
        </aside>

        <div class="about-body">
          <p v-reveal class="p-lead">
            我在这里用自己喜欢的样子生活。MtF——这句话写下来很轻，走到这里并不轻。所以我把这里收拾得安静一点，让每一个来的人都能坐下来。
          </p>

          <p v-reveal="0.05">
            有一段时间，我把眼睛蒙了起来。蒙眼没有让苦难消失，只让我离它更远；所以我试着重新睁眼，先只看自己能改变的那一小块。
          </p>

          <blockquote v-reveal="0.05">
            理想主义不是不懂现实，而是见过现实之后，仍然愿意为一点点更好的可能，做具体的事。
          </blockquote>

          <p v-reveal="0.05">
            这两年，我从机械臂和双目相机，慢慢走到 agent。具身智能是我认真走过的路，它教我怎么让机器看见距离；现在我更相信另一件事——agent 会接入万物，不是替人做主，而是把每一个细微的需求接住。
          </p>

          <p v-reveal="0.05">
            我是 INFP-T，容易共情，也容易敏感。敏感让我看见别人没说出口的部分，也让我需要一些安静的时刻。这个小站，就是其中一个。
          </p>

          <p v-reveal="0.05">
            我喜欢神秘而璀璨的东西：梵高的星夜、莫奈的日出、会折光的硅酸盐。它们都在做同一件事——把光留住一会儿。
          </p>

          <div class="threads-wrap">
            <p v-reveal class="threads-note">
              <span class="label"><span class="dot"></span>如果一定要用三条线介绍自己</span>
            </p>

            <ol class="threads">
              <li v-for="(t, i) in threads" :key="t.title" v-reveal="0.05 + i * 0.07" class="thread">
                <span class="thread-year">{{ t.year }}</span>
                <div class="thread-main">
                  <h3>{{ t.title }}</h3>
                  <p>{{ t.text }}</p>
                </div>
                <span class="thread-tag">{{ t.tag }}</span>
              </li>
            </ol>
          </div>

          <p v-reveal class="about-close">
            这个小站叫「会客屋」。不着急，慢慢看。
          </p>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.about {
  border-top: 1px solid var(--line-soft);
}

.about-lead {
  margin: clamp(44px, 6vw, 76px) 0 clamp(56px, 8vw, 96px);
  font-family: var(--serif);
  font-size: clamp(28px, 4vw, 56px);
  font-weight: 300;
  line-height: 1.55;
  letter-spacing: 0.02em;
  max-width: 21em;
}

.about-grid {
  display: grid;
  grid-template-columns: 290px minmax(0, 1fr);
  gap: clamp(40px, 7vw, 110px);
  align-items: start;
}

.about-aside {
  position: sticky;
  top: calc(var(--nav-h) + 30px);
}

.facts {
  border-top: 1px solid var(--line);
}
.facts > div {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  padding: 15px 0;
  border-bottom: 1px solid var(--line-soft);
}
.facts dt {
  font-size: 10px;
  letter-spacing: 0.24em;
  color: var(--muted-dim);
  text-transform: uppercase;
}
.facts dd {
  font-family: var(--serif);
  font-size: 15px;
  letter-spacing: 0.06em;
  color: var(--paper-soft);
  text-align: right;
}

.aside-figure {
  margin-top: 30px;
}
.aside-img {
  position: relative;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  background: #0a0e1b;
}
.aside-img img {
  position: absolute;
  inset: -6% 0;
  width: 100%;
  height: 112%;
  object-fit: cover;
  filter: saturate(0.82) brightness(0.92);
  will-change: transform;
}
.aside-figure figcaption {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding-top: 10px;
  font-size: 10px;
  letter-spacing: 0.14em;
  color: var(--muted-dim);
}
.cap-en {
  font-family: var(--serif);
  font-style: italic;
  font-size: 11px;
}

.about-body {
  padding-top: 6px;
}
.about-body p {
  max-width: 33em;
  margin-bottom: 26px;
  font-size: 16.5px;
  line-height: 2.05;
  color: #b6b3aa;
  letter-spacing: 0.02em;
}
.about-body .p-lead {
  font-size: 18.5px;
  color: var(--paper-soft);
}

blockquote {
  margin: 42px 0 44px;
  padding: 6px 0 6px 26px;
  border-left: 1px solid rgba(232, 194, 122, 0.45);
  font-family: var(--serif);
  font-size: clamp(22px, 2.2vw, 30px);
  font-weight: 300;
  line-height: 1.7;
  letter-spacing: 0.03em;
  color: var(--paper);
  max-width: 24em;
}

.threads-wrap {
  margin-top: clamp(48px, 6vw, 72px);
}
.threads-note {
  margin-bottom: 14px !important;
}
.thread {
  display: grid;
  grid-template-columns: 92px minmax(0, 1fr) auto;
  gap: 24px;
  align-items: start;
  padding: 24px 0;
  border-top: 1px solid var(--line-soft);
  transition: border-color 0.5s var(--ease);
}
.thread:last-child {
  border-bottom: 1px solid var(--line-soft);
}
.thread:hover {
  border-color: rgba(232, 194, 122, 0.4);
}
.thread-year {
  font-family: var(--serif);
  font-size: 13px;
  letter-spacing: 0.1em;
  color: var(--gold-soft);
  padding-top: 5px;
}
.thread-main h3 {
  font-family: var(--serif);
  font-size: 20px;
  font-weight: 400;
  letter-spacing: 0.05em;
  transition: transform 0.5s var(--ease);
}
.thread:hover .thread-main h3 {
  transform: translateX(6px);
}
.thread-main p {
  margin: 8px 0 0;
  font-size: 14px;
  line-height: 1.9;
  color: var(--muted);
  max-width: 34em;
}
.thread-tag {
  font-size: 9px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--muted-dim);
  border: 1px solid var(--line);
  padding: 5px 9px;
  translate: 0 2px;
}

.about-close {
  margin-top: 40px !important;
  font-family: var(--serif);
  font-size: 17px !important;
  letter-spacing: 0.12em;
  color: var(--muted) !important;
}

@media (max-width: 980px) {
  .about-grid {
    grid-template-columns: 1fr;
    gap: 48px;
  }
  .about-aside {
    position: static;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 28px;
    align-items: start;
  }
  .aside-figure {
    margin-top: 0;
  }
}

@media (max-width: 680px) {
  .about-aside {
    grid-template-columns: 1fr;
  }
  .aside-figure {
    display: none;
  }
  .about-body p {
    font-size: 15.5px;
    line-height: 1.95;
  }
  .about-body .p-lead {
    font-size: 17px;
  }
  .thread {
    grid-template-columns: 64px minmax(0, 1fr);
    gap: 16px;
  }
  .thread-tag {
    display: none;
  }
  .thread-main h3 {
    font-size: 18px;
  }
}
</style>
