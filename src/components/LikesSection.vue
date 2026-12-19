<script setup>
import SectionHead from './SectionHead.vue'
import SplitReveal from './SplitReveal.vue'

const closeText = '最想要的，还是和喜欢的人，\n一起浪费一段轻松的时光。'

const rows = [
  {
    index: '01',
    title: '音乐',
    en: 'Music',
    kicker: 'listen',
    note: '《烟火里的尘埃》《メズマライザー》，还有一堆术曲。',
    tags: ['术曲', '流行', '单曲循环'],
    eq: true,
  },
  {
    index: '02',
    title: '舞萌',
    en: 'maimai',
    kicker: 'play',
    note: '手感和节奏，比分数重要。打不好也开心。',
    tags: ['音游', '街机', '手台'],
  },
  {
    index: '03',
    title: '美食',
    en: 'Food',
    kicker: 'eat',
    note: '认真吃饭是正经事。吃到好吃的，会记很久。',
    tags: ['探店', '家常', '甜点'],
  },
  {
    index: '04',
    title: '新朋友',
    en: 'New Friends',
    kicker: 'meet',
    note: '喜欢听别人讲自己在做的事，也喜欢被带着玩。',
    tags: ['聊天', '好奇', '一起玩'],
  },
]
</script>

<template>
  <section id="likes" class="section likes">
    <div class="container">
      <SectionHead index="02" zh="喜欢" en="Likes" note="Small joys" />

      <div class="likes-intro">
        <span class="likes-tag">( 正在喜欢 )</span>
        <p v-reveal class="likes-lead">
          写代码之外，我把时间花在这些地方。<br />
          它们不产出什么，但会让我重新有电。
        </p>
      </div>

      <div class="likes-list">
        <div
          v-for="(row, i) in rows"
          :key="row.index"
          v-reveal="i * 0.06"
          class="likes-row"
          data-cursor
        >
          <span class="row-index">{{ row.index }}</span>

          <div class="row-main">
            <h3 class="row-title">
              {{ row.title }}
              <span v-if="row.eq" class="eq" aria-hidden="true">
                <i></i><i></i><i></i>
              </span>
            </h3>
            <p class="row-note">{{ row.note }}</p>
            <div class="row-meta">
              <span class="row-en">{{ row.en }}</span>
              <span class="row-tags">
                <span v-for="tag in row.tags" :key="tag">{{ tag }}</span>
              </span>
            </div>
          </div>

          <span class="row-kicker">{{ row.kicker }}</span>
        </div>
      </div>

      <div class="likes-close">
        <p class="likes-close-text">
          <SplitReveal tag="span" mode="scrub" :text="closeText" />
        </p>
        <p v-reveal class="likes-note">
          想聊音乐、约一场舞萌，或者只是找个地方坐一会儿——在
          <a href="https://x.com/Muhuahua3124" target="_blank" rel="noopener" class="u-link">X</a>
          上都能找到我。
        </p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.likes {
  border-top: 1px solid var(--line-soft);
}

.likes-intro {
  position: relative;
  display: flex;
  justify-content: flex-end;
  padding: clamp(36px, 5vw, 64px) 0 clamp(20px, 3vw, 34px);
}
.likes-tag {
  position: absolute;
  left: 0;
  bottom: clamp(24px, 3vw, 38px);
  font-size: 10px;
  letter-spacing: 0.24em;
  color: var(--muted-dim);
}
.likes-lead {
  font-family: var(--serif);
  font-size: clamp(20px, 2.2vw, 30px);
  font-weight: 300;
  line-height: 1.75;
  letter-spacing: 0.04em;
  color: var(--paper-soft);
  max-width: 33em;
  text-align: left;
  text-wrap: pretty;
}

.likes-list {
  border-bottom: 1px solid var(--line-soft);
}
.likes-row {
  position: relative;
  display: grid;
  grid-template-columns: 74px minmax(0, 1fr) auto;
  align-items: center;
  gap: 24px;
  padding: clamp(24px, 3.2vw, 40px) 0;
  border-top: 1px solid var(--line-soft);
  transition: background 0.6s var(--ease);
}
.likes-row::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  height: 1px;
  background: rgba(232, 194, 122, 0.6);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 0.9s var(--ease);
}
.likes-row:hover::after {
  transform: scaleX(1);
}

.row-index {
  font-family: var(--serif);
  font-size: 12px;
  letter-spacing: 0.14em;
  color: var(--muted-dim);
  align-self: start;
  padding-top: 10px;
}
.row-title {
  font-family: var(--serif);
  font-size: clamp(26px, 3.4vw, 46px);
  font-weight: 300;
  letter-spacing: 0.04em;
  line-height: 1.25;
  display: flex;
  align-items: center;
  gap: 16px;
  transition:
    transform 0.7s var(--ease),
    color 0.5s var(--ease);
}
.likes-row:hover .row-title {
  transform: translateX(10px);
  color: #fff8ea;
}

.eq {
  display: inline-flex;
  align-items: flex-end;
  gap: 3px;
  height: 0.5em;
  padding-bottom: 0.06em;
}
.eq i {
  display: block;
  width: 2px;
  height: 100%;
  background: var(--gold-soft);
  transform-origin: bottom;
  animation: eq-bars 1.15s ease-in-out infinite;
}
.eq i:nth-child(2) {
  animation-delay: 0.18s;
}
.eq i:nth-child(3) {
  animation-delay: 0.36s;
}
@keyframes eq-bars {
  0%,
  100% {
    transform: scaleY(0.28);
    opacity: 0.55;
  }
  50% {
    transform: scaleY(1);
    opacity: 1;
  }
}

.row-note {
  margin-top: 10px;
  font-size: 13.5px;
  line-height: 1.8;
  letter-spacing: 0.03em;
  color: var(--muted);
  text-wrap: pretty;
}
.row-meta {
  display: flex;
  align-items: center;
  gap: 18px;
  margin-top: 9px;
  flex-wrap: wrap;
}
.row-en {
  font-family: var(--serif);
  font-style: italic;
  font-size: 12.5px;
  letter-spacing: 0.08em;
  color: var(--muted-dim);
}
.row-tags {
  display: inline-flex;
  gap: 6px;
  flex-wrap: wrap;
}
.row-tags span {
  font-size: 9.5px;
  letter-spacing: 0.14em;
  color: var(--muted);
  border: 1px solid var(--line);
  padding: 3px 8px;
  white-space: nowrap;
}

.row-kicker {
  font-family: var(--serif);
  font-style: italic;
  font-size: 15px;
  letter-spacing: 0.12em;
  color: var(--gold-soft);
  opacity: 0.72;
  white-space: nowrap;
  transition: opacity 0.5s var(--ease);
}
.likes-row:hover .row-kicker {
  opacity: 1;
}

.likes-close {
  margin-top: clamp(56px, 8vw, 110px);
  padding-top: clamp(30px, 4vw, 54px);
  border-top: 1px solid var(--line-soft);
  text-align: right;
}
.likes-close-text {
  font-family: var(--serif);
  font-size: clamp(25px, 3.3vw, 47px);
  font-weight: 300;
  line-height: 1.68;
  letter-spacing: 0.05em;
  color: var(--paper);
  max-width: 17em;
  margin-left: auto;
  text-align: left;
}
.likes-note {
  margin-top: 26px;
  font-size: 12.5px;
  letter-spacing: 0.08em;
  color: var(--muted-dim);
}
.likes-note a {
  color: var(--gold-soft);
}

@media (max-width: 860px) {
  .likes-intro {
    flex-direction: column;
    align-items: flex-start;
    justify-content: flex-start;
  }
  .likes-tag {
    position: static;
    margin-bottom: 14px;
  }
  .likes-lead {
    font-size: 17px;
    line-height: 1.9;
  }
  .likes-row {
    grid-template-columns: 44px minmax(0, 1fr);
    gap: 14px;
    padding: 22px 0;
  }
  .row-kicker {
    display: none;
  }
  .row-title {
    font-size: 22px;
    letter-spacing: 0.02em;
  }
  .row-note {
    margin-top: 7px;
    font-size: 12.5px;
    line-height: 1.75;
  }
  .row-meta {
    margin-top: 7px;
    gap: 10px;
  }
  .row-tags span {
    font-size: 9px;
    padding: 2px 6px;
    letter-spacing: 0.1em;
  }
  .likes-close-text {
    font-size: 24px;
    line-height: 1.7;
  }
}

@media (prefers-reduced-motion: reduce) {
  .eq i {
    animation: none;
  }
}
</style>
