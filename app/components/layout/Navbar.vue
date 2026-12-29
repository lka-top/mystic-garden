<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import ThemeToggle from './ThemeToggle.vue'
import NavbarSearch from './NavbarSearch.vue'

const route = useRoute()

// 原生滚动状态监听（顶部通透 ↔ 悬浮胶囊 + 阅读进度条）
const scrollY = ref(0)
const scrollProgress = ref(0)

const isScrolled = computed(() => scrollY.value > 50)
const isTransparentMode = computed(() => !isScrolled.value)

function updateScrollState() {
  if (typeof window === 'undefined') return
  scrollY.value = window.scrollY
  const docHeight = document.documentElement.scrollHeight - window.innerHeight
  if (docHeight > 0) {
    scrollProgress.value = Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100))
  } else {
    scrollProgress.value = 0
  }
}

onMounted(() => {
  window.addEventListener('scroll', updateScrollState, { passive: true })
  window.addEventListener('resize', updateScrollState, { passive: true })
  updateScrollState()
})

watch(
  () => route.fullPath,
  async () => {
    await nextTick()
    updateScrollState()
  }
)

onUnmounted(() => {
  window.removeEventListener('scroll', updateScrollState)
  window.removeEventListener('resize', updateScrollState)
})
</script>

<template>
  <!-- 1. 全局顶部动态渐变阅读进度条 -->
  <div
    v-show="scrollProgress > 0"
    class="fixed top-0 left-0 h-[3px] bg-gradient-to-r from-sky-400 via-sky-500 to-rose-400 z-[60] transition-all duration-100 ease-out shadow-sm pointer-events-none"
    :style="{ width: `${scrollProgress}%` }"
  />

  <!-- 2. 极简动态响应式导航栏（单页模式：仅品牌 + 搜索 + 主题切换） -->
  <header
    :class="[
      'fixed top-0 inset-x-0 z-50 select-none transition-all duration-500 ease-out',
      isTransparentMode
        ? 'py-3 sm:py-4 px-4 sm:px-8 bg-gradient-to-b from-black/55 via-black/20 to-transparent backdrop-blur-[2px]'
        : 'pt-3 px-3 sm:px-6 pointer-events-none'
    ]"
  >
    <div
      :class="[
        'transition-all duration-500 ease-out',
        isTransparentMode
          ? 'w-full max-w-7xl mx-auto flex items-center justify-between pointer-events-auto'
          : 'max-w-5xl mx-auto pointer-events-auto'
      ]"
    >
      <nav
        :class="[
          'flex items-center justify-between transition-all duration-500 ease-out',
          isTransparentMode
            ? 'w-full h-12 bg-transparent border-transparent shadow-none px-2'
            : 'px-4 sm:px-5 h-14 rounded-full border border-sky-100/70 dark:border-slate-700/80 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl shadow-lg shadow-sky-950/[0.06] dark:shadow-black/50 hover:border-sky-400/40'
        ]"
      >
        <!-- 左侧品牌标识 -->
        <NuxtLink to="/" class="flex flex-col group py-0.5">
          <span
            :class="[
              'font-bold text-sm sm:text-base tracking-tight transition-colors',
              isTransparentMode
                ? 'text-white drop-shadow-md group-hover:text-sky-200'
                : 'text-slate-900 dark:text-white group-hover:text-sky-600 dark:group-hover:text-sky-400'
            ]"
          >
            神秘花园
          </span>
          <span
            :class="[
              'text-[9px] font-mono uppercase tracking-widest leading-none font-semibold transition-colors',
              isTransparentMode
                ? 'text-white/80 drop-shadow-xs'
                : 'text-sky-600/70 dark:text-sky-400/70'
            ]"
          >
            Azure Garden
          </span>
        </NuxtLink>

        <!-- 右侧极简工具区（原地伸缩搜索 + 亮暗切换） -->
        <div class="flex items-center gap-1.5 sm:gap-2">
          <NavbarSearch :is-transparent="isTransparentMode" />
          <ThemeToggle :is-transparent="isTransparentMode" />
        </div>
      </nav>
    </div>
  </header>
</template>
