<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { Search, X, Loader2, BookOpen, CornerDownLeft, ArrowRight } from 'lucide-vue-next'
import { useDebounceFn, onClickOutside } from '@vueuse/core'
import { useStaticSearch, type StaticSearchHit } from '~/composables/useStaticSearch'

interface Props {
  isTransparent?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  isTransparent: false
})

const containerRef = ref<HTMLElement | null>(null)
const inputRef = ref<HTMLInputElement | null>(null)
const isExpanded = ref(false)
const keyword = ref('')
const searching = ref(false)
const selectedIndex = ref(0)
const results = ref<StaticSearchHit[]>([])

const { loading: indexLoading, loadError, ensureIndexLoaded, search } = useStaticSearch()

const isLoading = computed(() => searching.value || indexLoading.value)
const hasResults = computed(() => results.value.length > 0)

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** 安全高亮搜索关键词（先做 HTML 转义再包裹 mark） */
function highlightText(text: string, q: string): string {
  const safeText = escapeHtml(text)
  const tokens = q
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map(token => escapeHtml(token).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))

  if (tokens.length === 0) return safeText
  const regex = new RegExp(`(${tokens.join('|')})`, 'gi')
  return safeText.replace(
    regex,
    '<mark class="bg-sky-500/25 text-sky-600 dark:text-sky-300 font-bold px-0.5 rounded">$1</mark>'
  )
}

const runSearch = useDebounceFn(async (q: string) => {
  const trimmed = q.trim()
  if (!trimmed) {
    results.value = []
    searching.value = false
    return
  }

  searching.value = true
  try {
    results.value = await search(trimmed)
    selectedIndex.value = 0
  } finally {
    searching.value = false
  }
}, 140)

watch(keyword, (val) => {
  if (val.trim()) {
    searching.value = true
  }
  runSearch(val)
})

function expandSearch() {
  isExpanded.value = true
  void ensureIndexLoaded()
  nextTick(() => {
    inputRef.value?.focus()
  })
}

function collapseSearch() {
  isExpanded.value = false
  keyword.value = ''
  results.value = []
  selectedIndex.value = 0
}

onClickOutside(containerRef, () => {
  if (isExpanded.value) {
    collapseSearch()
  }
})

function handleSelect(item: StaticSearchHit) {
  collapseSearch()
  navigateTo(item.url)
}

function handleKeydown(e: KeyboardEvent) {
  if (!isExpanded.value) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      expandSearch()
    }
    return
  }

  if (e.key === 'Escape') {
    e.preventDefault()
    collapseSearch()
  } else if (e.key === 'ArrowDown') {
    e.preventDefault()
    if (results.value.length > 0) {
      selectedIndex.value = (selectedIndex.value + 1) % results.value.length
    }
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    if (results.value.length > 0) {
      selectedIndex.value = (selectedIndex.value - 1 + results.value.length) % results.value.length
    }
  } else if (e.key === 'Enter') {
    e.preventDefault()
    const selectedResult = results.value[selectedIndex.value]
    if (selectedResult) {
      handleSelect(selectedResult)
    }
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <div ref="containerRef" class="relative inline-flex items-center">
    <!-- 1. 导航栏原地伸缩搜索框 -->
    <div
      :class="[
        'relative flex items-center transition-all duration-300 ease-out rounded-full overflow-hidden',
        isExpanded
          ? 'w-52 sm:w-64 pl-3 pr-2 py-1.5 ' + (props.isTransparent
              ? 'bg-black/40 backdrop-blur-xl border border-white/20 shadow-lg text-white'
              : 'bg-white/95 dark:bg-[#1a2542]/95 backdrop-blur-xl border border-sky-200/80 dark:border-slate-700 shadow-md text-slate-800 dark:text-slate-100')
          : 'w-8 h-8 sm:w-9 sm:h-9 justify-center cursor-pointer ' + (props.isTransparent
              ? 'text-white/90 hover:text-white hover:bg-white/20'
              : 'text-slate-600 hover:text-sky-600 dark:text-slate-400 dark:hover:text-sky-400 hover:bg-sky-50 dark:hover:bg-slate-800/80')
      ]"
      title="搜索文章 (Ctrl+K)"
      @click="!isExpanded && expandSearch()"
    >
      <Search
        :class="[
          'w-4 h-4 shrink-0 transition-colors',
          isExpanded ? (props.isTransparent ? 'text-white/90 mr-2' : 'text-sky-500 dark:text-sky-400 mr-2') : ''
        ]"
      />

      <input
        v-if="isExpanded"
        ref="inputRef"
        v-model="keyword"
        type="text"
        placeholder="搜索文章标题、标签或正文..."
        class="w-full text-xs bg-transparent focus:outline-none placeholder:text-slate-400/80"
        @keydown="handleKeydown"
      >

      <div v-if="isExpanded" class="flex items-center gap-1 shrink-0 ml-1">
        <Loader2 v-if="isLoading" class="w-3 h-3 text-sky-400 animate-spin" />
        <button
          type="button"
          class="p-0.5 rounded-full hover:bg-white/20 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
          title="收起搜索"
          @click.stop="collapseSearch"
        >
          <X class="w-3.5 h-3.5" />
        </button>
      </div>
    </div>

    <!-- 2. 悬浮联想气泡结果卡 -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0 translate-y-2 scale-95"
      enter-to-class="opacity-100 translate-y-0 scale-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100 translate-y-0 scale-100"
      leave-to-class="opacity-0 translate-y-2 scale-95"
    >
      <div
        v-if="isExpanded && keyword.trim()"
        class="absolute right-0 top-full mt-2.5 w-80 sm:w-96 max-h-[70vh] overflow-y-auto rounded-3xl bg-white/95 dark:bg-[#131c31]/95 backdrop-blur-2xl border border-sky-100 dark:border-slate-800 shadow-2xl z-50 p-2 space-y-1"
      >
        <div v-if="isLoading && results.length === 0" class="py-8 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
          <Loader2 class="w-4 h-4 animate-spin text-sky-500" />
          <span>正在检索文章...</span>
        </div>

        <div v-else-if="loadError" class="py-6 text-center text-xs text-rose-500">
          {{ loadError }}
        </div>

        <div v-else-if="!isLoading && !hasResults" class="py-8 text-center space-y-1">
          <div class="text-xs text-slate-500 dark:text-slate-400">
            未找到与「<span class="text-sky-500 font-bold">{{ keyword }}</span>」相关的文章
          </div>
          <p class="text-[10px] text-slate-400">
            尝试更换更简短的关键词
          </p>
        </div>

        <div v-else class="space-y-1">
          <div class="px-3 py-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
            <span>命中文章 ({{ results.length }})</span>
            <span class="text-[9px] font-mono text-sky-500">↑ ↓ 选择 · Enter 打开</span>
          </div>

          <div
            v-for="(item, index) in results"
            :key="item.slug"
            :class="[
              'group flex items-start gap-2.5 p-2.5 rounded-2xl cursor-pointer transition-all duration-150 text-left',
              selectedIndex === index
                ? 'bg-sky-50 dark:bg-slate-800/90 border border-sky-200/60 dark:border-sky-500/30 shadow-xs'
                : 'hover:bg-slate-50 dark:hover:bg-slate-800/50 border border-transparent'
            ]"
            @click="handleSelect(item)"
            @mouseenter="selectedIndex = index"
          >
            <div class="w-7 h-7 rounded-xl flex items-center justify-center shrink-0 mt-0.5 bg-sky-100/80 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400">
              <BookOpen class="w-3.5 h-3.5" />
            </div>

            <div class="flex-1 min-w-0 space-y-0.5">
              <div class="flex items-center gap-1.5">
                <span class="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-700/60 text-slate-600 dark:text-slate-300 shrink-0">
                  {{ item.category }}
                </span>
                <h4
                  class="text-xs font-bold text-slate-800 dark:text-slate-100 truncate group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors"
                  v-html="highlightText(item.title, keyword)"
                />
              </div>

              <p
                v-if="item.snippet"
                class="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 leading-normal"
                v-html="highlightText(item.snippet, keyword)"
              />
            </div>

            <div class="shrink-0 self-center">
              <CornerDownLeft v-if="selectedIndex === index" class="w-3 h-3 text-sky-500" />
              <ArrowRight v-else class="w-3 h-3 text-slate-300 dark:text-slate-600 group-hover:text-slate-400" />
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>
