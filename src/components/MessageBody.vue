<script setup>
import { computed } from 'vue'
import MarkdownIt from 'markdown-it'

const props = defineProps({ content: { type: String, default: '' } })
const md = new MarkdownIt({ html: false, breaks: true, linkify: true })
// 消息来自模型；禁用原始 HTML，保留解析器默认的链接协议检查。
md.renderer.rules.link_open = (tokens, index, options, env, renderer) => {
  tokens[index].attrSet('target', '_blank')
  tokens[index].attrSet('rel', 'noopener noreferrer')
  return renderer.renderToken(tokens, index, options)
}
const html = computed(() => md.render(props.content || ''))
</script>

<template>
  <div class="md" v-html="html"></div>
</template>

<style scoped>
.md {
  font-size: 14.5px;
  line-height: 1.95;
  letter-spacing: 0.03em;
  color: var(--paper-soft);
  overflow-wrap: anywhere;
  white-space: normal;
  min-width: 0;
  max-width: 100%;
}
.md :deep(:is(p, h1, h2, h3, h4, h5, h6, ul, ol, pre, blockquote, table, hr)) { margin: 0; }
.md :deep(> * + *) { margin-top: 0.85em; }
.md :deep(:is(h1, h2, h3, h4, h5, h6, strong)) { color: var(--paper); font-weight: 600; }
.md :deep(:is(h1, h2, h3, h4, h5, h6)) { line-height: 1.5; font-size: 1.1em; }
.md :deep(h1) { font-size: 1.45em; }
.md :deep(h2) { font-size: 1.3em; }
.md :deep(h3) { font-size: 1.16em; }
.md :deep(a) { color: var(--gold-soft); text-decoration: underline; text-underline-offset: 3px; }
.md :deep(ul) { list-style: disc; }
.md :deep(ol) { list-style: decimal; }
.md :deep(:is(ul, ol)) { padding-left: 1.75em; }
.md :deep(li::marker) { color: var(--gold-soft); }
.md :deep(blockquote) { border-left: 3px solid var(--gold-soft); padding-left: 1em; }
.md :deep(hr) { border: 0; border-top: 1px solid var(--line-soft); }
.md :deep(code) { font: 0.89em/1.75 ui-monospace, Consolas, monospace; letter-spacing: normal; }
.md :deep(:not(pre) > code) { padding: 2px 5px; background: #efe9dd14; color: var(--gold-soft); }
.md :deep(pre), .md :deep(table) { max-width: 100%; overflow-x: auto; }
.md :deep(pre) {
  padding: 14px 16px;
  border: 1px solid var(--line-soft);
  border-radius: 3px;
  background: rgba(5, 8, 16, 0.72);
  color: #cfd6e6;
  white-space: pre;
}
.md :deep(table) { display: block; border-collapse: collapse; }
.md :deep(:is(th, td)) { border: 1px solid var(--line-soft); padding: 5px 12px; white-space: nowrap; }
.md :deep(th) { background: #efe9dd0d; color: var(--paper); }
.md :deep(img) { max-width: 100%; height: auto; }
</style>
