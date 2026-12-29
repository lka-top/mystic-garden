<script setup lang="ts">
import { Tag as TagIcon } from 'lucide-vue-next'
import { useContentIndex } from '~/composables/useContent'

interface Props {
  activeTag?: string
}

const props = withDefaults(defineProps<Props>(), {
  activeTag: ''
})

const emit = defineEmits<{
  (e: 'selectTag', slug: string): void
}>()

const contentIndex = useContentIndex()
const tags = contentIndex.tags

// 原版糖果多彩颜色循环
const tagColors = [
  'bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300 border-sky-200/60 dark:border-sky-800/50 hover:bg-sky-500 hover:text-white',
  'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200/60 dark:border-rose-800/50 hover:bg-rose-500 hover:text-white',
  'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200/60 dark:border-emerald-800/50 hover:bg-emerald-500 hover:text-white',
  'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200/60 dark:border-amber-800/50 hover:bg-amber-500 hover:text-white',
  'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 border-indigo-200/60 dark:border-indigo-800/50 hover:bg-indigo-500 hover:text-white'
]
</script>

<template>
  <div class="md3-card p-5 select-none">
    <div class="flex items-center justify-between pb-3 mb-3 border-b border-sky-100/70 dark:border-slate-800/80">
      <div class="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
        <TagIcon class="w-4 h-4 text-rose-500" />
        <span>兴趣标签</span>
      </div>
      <span class="text-[10px] font-mono text-rose-500/80 font-semibold">({{ tags.length }})</span>
    </div>

    <div v-if="tags.length > 0" class="flex flex-wrap gap-2">
      <button
        v-for="(tag, i) in tags"
        :key="tag.slug"
        type="button"
        :class="[
          'px-3 py-1 rounded-full text-xs font-semibold border transition-all duration-200 hover:scale-105 cursor-pointer',
          props.activeTag === tag.slug
            ? 'bg-sky-500 text-white border-sky-500 ring-2 ring-sky-400/40 shadow-sm'
            : tagColors[i % tagColors.length]
        ]"
        @click="emit('selectTag', tag.slug)"
      >
        #{{ tag.name }}
      </button>
    </div>
    <div v-else class="text-xs text-slate-400 text-center py-2">
      暂无标签
    </div>
  </div>
</template>
