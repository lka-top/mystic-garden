<script setup lang="ts">
import { ref, onMounted, watch, nextTick } from 'vue'

interface Props {
  html: string
}

const props = defineProps<Props>()
const containerRef = ref<HTMLElement | null>(null)

/** 为构建期 Shiki 代码块渐进增强“一键复制”按钮（不干扰 SSR/SSG 初始 HTML） */
function enhanceCodeBlocks() {
  const root = containerRef.value
  if (!root) return

  const blocks = root.querySelectorAll<HTMLPreElement>('pre.shiki')
  blocks.forEach((pre) => {
    if (pre.dataset.copyEnhanced === 'true') return
    pre.dataset.copyEnhanced = 'true'
    pre.classList.add('relative', 'group')

    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'code-copy-btn'
    button.textContent = '复制'
    button.setAttribute('aria-label', '复制代码')

    let resetTimer: ReturnType<typeof setTimeout> | null = null
    button.addEventListener('click', async () => {
      const code = pre.querySelector('code')?.textContent || pre.textContent || ''
      try {
        await navigator.clipboard.writeText(code)
        button.textContent = '已复制'
        button.dataset.copied = 'true'
      } catch {
        button.textContent = '复制失败'
      }
      if (resetTimer) clearTimeout(resetTimer)
      resetTimer = setTimeout(() => {
        button.textContent = '复制'
        delete button.dataset.copied
      }, 1800)
    })

    pre.appendChild(button)
  })
}

onMounted(() => {
  enhanceCodeBlocks()
})

watch(
  () => props.html,
  async () => {
    await nextTick()
    enhanceCodeBlocks()
  }
)
</script>

<template>
  <div
    ref="containerRef"
    class="prose-article prose prose-slate dark:prose-invert max-w-none select-text"
    v-html="props.html"
  />
</template>
