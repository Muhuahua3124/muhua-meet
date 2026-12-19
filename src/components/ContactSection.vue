<script setup>
import { inject, onBeforeUnmount, onMounted, ref } from 'vue'
import SectionHead from './SectionHead.vue'
import SplitReveal from './SplitReveal.vue'

const lenis = inject('lenis', null)
const contactTitle = '如果你也相信，\n温柔可以是一种力量'
const time = ref('')
const year = new Date().getFullYear()
let timer

function tick() {
  try {
    time.value = new Intl.DateTimeFormat('zh-CN', {
      timeZone: 'Asia/Shanghai',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date())
  } catch {
    time.value = new Date().toTimeString().slice(0, 5)
  }
}

function toTop() {
  if (lenis?.value) lenis.value.scrollTo(0, { duration: 1.6 })
  else window.scrollTo({ top: 0, behavior: 'smooth' })
}

onMounted(() => {
  tick()
  timer = setInterval(tick, 30000)
})

onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <section id="contact" class="section contact">
    <div class="contact-glow" aria-hidden="true"></div>

    <div class="container">
      <SectionHead index="04" zh="联系" en="Contact" note="Say hello" />

      <h2 class="contact-title">
        <SplitReveal :text="contactTitle" :stagger="0.03" />
      </h2>

      <div class="contact-grid">
        <div class="contact-main">
          <p v-reveal class="contact-sub">
            我不太会推销自己，但很愿意听你说说你在做的事。<br />
            技术、审美、或者只是今天的心情，都可以。
          </p>

          <a
            v-reveal="0.08"
            class="contact-link"
            href="https://x.com/Muhuahua3124"
            target="_blank"
            rel="noopener"
            data-cursor
          >
            <span class="cl-label">X / Twitter</span>
            <span class="cl-value">@Muhuahua3124</span>
            <span class="cl-arrow" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M6 18L18 6M18 6H8M18 6v10" />
              </svg>
            </span>
          </a>

          <a
            v-reveal="0.12"
            class="contact-link contact-link--qq"
            href="https://wpa.qq.com/msgrd?v=3&uin=2894649049&site=qq&menu=yes"
            target="_blank"
            rel="noopener"
            data-cursor
          >
            <span class="cl-label">QQ</span>
            <span class="cl-value">2894649049</span>
            <span class="cl-arrow" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M6 18L18 6M18 6H8M18 6v10" />
              </svg>
            </span>
          </a>
        </div>

        <div v-reveal="0.12" class="contact-aside">
          <p class="aside-line">
            想说的话，可以在 X 或 QQ 上找到我。<br />
            或者，在现实里遇见。
          </p>
          <div class="aside-meta">
            <span><span class="dot"></span> 此刻 · 中国 {{ time }}</span>
            <span>常年在线，偶尔发呆</span>
          </div>
        </div>
      </div>
    </div>

    <footer class="footer">
      <div class="container footer-inner">
        <div class="f-brand">
          <span class="f-cn">木花会客屋</span>
          <span class="f-en">MUHUA'S ROOM</span>
        </div>
        <p class="f-mid">用 Vue、GSAP 和一点星光搭的。</p>
        <div class="f-right">
          <span>© {{ year }} 木花花</span>
          <button class="to-top u-link" type="button" @click="toTop">回到顶部 ↑</button>
        </div>
      </div>
    </footer>
  </section>
</template>

<style scoped>
.contact {
  position: relative;
  border-top: 1px solid var(--line-soft);
  padding-bottom: 0;
  overflow: hidden;
}
.contact-glow {
  position: absolute;
  left: 50%;
  bottom: -30%;
  width: 1100px;
  height: 700px;
  transform: translateX(-50%);
  background: radial-gradient(
    ellipse,
    rgba(139, 123, 247, 0.12) 0%,
    rgba(127, 216, 203, 0.06) 40%,
    transparent 70%
  );
  pointer-events: none;
}

.contact-title {
  position: relative;
  margin: clamp(48px, 7vw, 90px) 0 clamp(40px, 5vw, 64px);
  font-family: var(--serif);
  font-size: clamp(38px, 6.6vw, 94px);
  font-weight: 300;
  line-height: 1.35;
  letter-spacing: 0.03em;
  max-width: 13em;
}

.contact-grid {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(0, 0.6fr);
  gap: clamp(40px, 7vw, 110px);
  align-items: end;
}

.contact-sub {
  font-size: 14px;
  line-height: 2.1;
  color: var(--muted);
  margin-bottom: 44px;
}

.contact-link {
  display: grid;
  grid-template-columns: 130px minmax(0, 1fr) auto;
  align-items: center;
  gap: 20px;
  padding: 26px 0;
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
  transition: border-color 0.5s var(--ease);
}
.contact-link:hover {
  border-color: rgba(232, 194, 122, 0.5);
}
.cl-label {
  font-size: 10px;
  letter-spacing: 0.24em;
  text-transform: uppercase;
  color: var(--muted-dim);
}
.cl-value {
  font-family: var(--serif);
  font-size: clamp(24px, 3vw, 42px);
  font-weight: 300;
  letter-spacing: 0.05em;
  font-variant-numeric: lining-nums;
  transition: color 0.5s var(--ease);
}
.contact-link:hover .cl-value {
  color: var(--gold);
}
.cl-arrow {
  display: grid;
  place-items: center;
  width: 58px;
  height: 58px;
  border: 1px solid var(--line);
  border-radius: 50%;
  transition:
    background 0.5s var(--ease),
    border-color 0.5s var(--ease),
    transform 0.7s var(--ease);
}
.cl-arrow svg {
  width: 20px;
  height: 20px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.1;
  transition: stroke 0.4s;
}
.contact-link:hover .cl-arrow {
  background: var(--gold);
  border-color: var(--gold);
  color: #0a0e1b;
  transform: rotate(45deg);
}
.contact-link--qq {
  border-top: 0;
}
.contact-link--qq .cl-value {
  font-size: clamp(22px, 2.4vw, 34px);
  letter-spacing: 0.08em;
}

.contact-aside {
  padding-bottom: 12px;
}
.aside-line {
  font-family: var(--serif);
  font-size: 17px;
  line-height: 1.95;
  letter-spacing: 0.05em;
  color: var(--paper-soft);
}
.aside-meta {
  margin-top: 30px;
  padding-top: 16px;
  border-top: 1px solid var(--line-soft);
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-size: 10.5px;
  letter-spacing: 0.14em;
  color: var(--muted-dim);
}
.aside-meta .dot {
  display: inline-block;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--mint);
  margin-right: 6px;
  translate: 0 -2px;
  box-shadow: 0 0 8px rgba(127, 216, 203, 0.8);
}

.footer {
  position: relative;
  margin-top: clamp(80px, 10vw, 150px);
  border-top: 1px solid var(--line-soft);
  padding: 30px 0 34px;
}
.footer-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  flex-wrap: wrap;
}
.f-brand {
  display: flex;
  align-items: baseline;
  gap: 10px;
}
.f-cn {
  font-family: var(--serif);
  font-size: 15px;
  letter-spacing: 0.14em;
}
.f-en {
  font-family: var(--serif);
  font-style: italic;
  font-size: 10px;
  letter-spacing: 0.18em;
  color: var(--muted-dim);
}
.f-mid {
  font-size: 10.5px;
  letter-spacing: 0.12em;
  color: var(--muted-dim);
}
.f-right {
  display: flex;
  align-items: center;
  gap: 26px;
  font-size: 10.5px;
  letter-spacing: 0.1em;
  color: var(--muted-dim);
}
.to-top {
  color: var(--muted);
  letter-spacing: 0.1em;
  transition: color 0.4s;
}
.to-top:hover {
  color: var(--gold);
}

@media (max-width: 900px) {
  .contact-grid {
    grid-template-columns: 1fr;
    gap: 44px;
  }
  .contact-aside {
    padding-bottom: 0;
  }
  .aside-meta {
    max-width: 320px;
  }
  .footer-inner {
    flex-direction: column;
    align-items: flex-start;
    gap: 14px;
  }
}

@media (max-width: 640px) {
  .contact-title {
    font-size: clamp(30px, 8.4vw, 38px);
    letter-spacing: 0.02em;
  }
  .contact-link {
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 14px;
    padding: 22px 0;
  }
  .cl-label {
    display: none;
  }
  .cl-value {
    font-size: 22px;
  }
  .contact-link--qq .cl-value::before {
    content: 'QQ';
    font-family: var(--sans);
    font-size: 10px;
    letter-spacing: 0.22em;
    color: var(--muted-dim);
    margin-right: 10px;
    translate: 0 -2px;
  }
  .cl-arrow {
    width: 44px;
    height: 44px;
  }
  .contact-title :deep(.st-line) {
    display: block;
  }
}
</style>
