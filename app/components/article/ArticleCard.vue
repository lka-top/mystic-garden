<script setup lang="ts">
import { computed } from 'vue'
import { Calendar, Clock, Pin, ArrowRight } from 'lucide-vue-next'
import dayjs from 'dayjs'
import type { ArticleSummary } from '~/types'

interface Props {
  article: ArticleSummary
  index?: number
}

const props = withDefaults(defineProps<Props>(), {
  index: 0
})

// 无封面文章按序号柔和轮换冷暖浅色调，让多列卡片更有层次感
const fallbackGradientClass = computed(() => {
  const palettes = [
    'from-sky-500/20 via-cyan-400/15 to-indigo-400/10 text-sky-600/45 dark:text-sky-300/45',
    'from-rose-400/20 via-sky-400/15 to-violet-400/10 text-rose-500/45 dark:text-rose-300/45',
    'from-indigo-500/20 via-sky-400/15 to-teal-400/10 text-indigo-600/45 dark:text-indigo-300/45'
  ]
  return palettes[props.index % palettes.length]
})
</script>

<template>
  <article
    v-motion
    :initial="{ opacity: 0, y: 18, scale: 0.99 }"
    :visible-once="{
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 380,
        delay: Math.min((props.index % 9) * 55, 320),
        ease: 'easeOut'
      }
    }"
    class="md3-card group relative flex flex-col h-full overflow-hidden hover:-translate-y-1 transition-all duration-300"
  >
    <!-- 1. 顶部 16:10 封面区 -->
    <div class="w-full aspect-[16/10] shrink-0 overflow-hidden relative bg-sky-50 dark:bg-slate-800/90">
      <img
        v-if="article.coverImage"
        :src="article.coverImage"
        :alt="article.title"
        class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
        loading="lazy"
        decoding="async"
      >
      <div
        v-else
        :class="['w-full h-full bg-gradient-to-br flex items-center justify-center', fallbackGradientClass]"
      >
        <span class="font-mono text-4xl font-black tracking-tighter select-none">
          #{{ (props.index + 1).toString().padStart(2, '0') }}
        </span>
      </div>

      <!-- 置顶推荐徽章 -->
      <div v-if="article.isPinned" class="absolute top-3 left-3">
        <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-bold bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-md">
          <Pin class="w-3 h-3" />
          置顶
        </span>
      </div>
    </div>

    <!-- 2. 内容与元信息主体 -->
    <div class="flex-1 flex flex-col justify-between p-5 gap-4">
      <div class="space-y-2.5">
        <!-- 分类与标签 -->
        <div class="flex flex-wrap items-center gap-1.5">
          <span
            v-if="article.category"
            class="px-2.5 py-0.5 rounded-lg text-[11px] font-semibold bg-sky-500/10 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300 border border-sky-200/50 dark:border-sky-800/50"
          >
            {{ article.category.name }}
          </span>

          <span
            v-for="tag in article.tags.slice(0, 2)"
            :key="tag.slug"
            class="text-[11px] text-slate-400 dark:text-slate-500 font-mono"
          >
            #{{ tag.name }}
          </span>
        </div>

        <!-- 标题（全卡可点击） -->
        <h2 class="text-base sm:text-[17px] font-bold leading-snug tracking-tight text-slate-900 dark:text-white group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors line-clamp-2">
          <NuxtLink :to="`/articles/${article.slug}`" class="focus:outline-none">
            <span class="absolute inset-0" aria-hidden="true" />
            {{ article.title }}
          </NuxtLink>
        </h2>

        <!-- 摘要 -->
        <p class="text-xs sm:text-[13px] text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
          {{ article.summary }}
        </p>
      </div>

      <!-- 3. 底部日期与阅读入口 -->
      <div class="flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500 pt-3 border-t border-sky-100/60 dark:border-slate-800/80">
        <div class="flex items-center gap-3 font-mono">
          <span class="flex items-center gap-1">
            <Calendar class="w-3.5 h-3.5 text-sky-500" />
            {{ dayjs(article.createdAt).format('YYYY-MM-DD') }}
          </span>
          <span class="flex items-center gap-1">
            <Clock class="w-3.5 h-3.5 text-rose-400" />
            {{ article.readingTime }} 分钟
          </span>
        </div>

        <span class="inline-flex items-center gap-1 text-xs font-bold text-sky-600 dark:text-sky-400 group-hover:translate-x-1 transition-transform duration-200">
          <span>阅读</span>
          <ArrowRight class="w-3.5 h-3.5" />
        </span>
      </div>
    </div>
  </article>
</template>
