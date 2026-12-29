<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { BookOpen, X, FileText } from 'lucide-vue-next'
import { useContentIndex } from '~/composables/useContent'
import ArticleCard from '~/components/article/ArticleCard.vue'
import Pagination from '~/components/ui/Pagination.vue'
import Button from '~/components/ui/Button.vue'
import HeroBanner from '~/components/layout/HeroBanner.vue'
import ProfileCard from '~/components/layout/ProfileCard.vue'
import LiveClock from '~/components/ui/LiveClock.vue'
import SidebarWidgets from '~/components/layout/SidebarWidgets.vue'

const PAGE_SIZE = 9

const route = useRoute()
const router = useRouter()
const contentIndex = useContentIndex()

const articles = contentIndex.articles
const categories = contentIndex.categories
const tags = contentIndex.tags

function readQueryString(value: unknown): string {
  if (Array.isArray(value)) return typeof value[0] === 'string' ? value[0] : ''
  return typeof value === 'string' ? value : ''
}

const activeCategory = ref(readQueryString(route.query.category))
const activeTag = ref(readQueryString(route.query.tag))
const activeKeyword = ref(readQueryString(route.query.q))
const page = ref(Math.max(1, Number.parseInt(readQueryString(route.query.page), 10) || 1))

watch(
  () => route.query,
  (query) => {
    activeCategory.value = readQueryString(query.category)
    activeTag.value = readQueryString(query.tag)
    activeKeyword.value = readQueryString(query.q)
    page.value = Math.max(1, Number.parseInt(readQueryString(query.page), 10) || 1)
  }
)

const activeTagName = computed(() => {
  if (!activeTag.value) return ''
  return tags.find(t => t.slug === activeTag.value)?.name || activeTag.value
})

const filteredArticles = computed(() => {
  const kw = activeKeyword.value.trim().toLowerCase()
  return articles.filter((article) => {
    if (activeCategory.value && article.category?.slug !== activeCategory.value) {
      return false
    }
    if (activeTag.value && !article.tags.some(t => t.slug === activeTag.value)) {
      return false
    }
    if (kw) {
      const hay = `${article.title} ${article.summary} ${article.category?.name || ''} ${article.tags.map(t => t.name).join(' ')}`.toLowerCase()
      if (!hay.includes(kw)) return false
    }
    return true
  })
})

const totalPages = computed(() => Math.max(1, Math.ceil(filteredArticles.value.length / PAGE_SIZE)))
const safePage = computed(() => Math.min(page.value, totalPages.value))

const pagedArticles = computed(() => {
  const start = (safePage.value - 1) * PAGE_SIZE
  return filteredArticles.value.slice(start, start + PAGE_SIZE)
})

const hasActiveFilter = computed(() => Boolean(activeCategory.value || activeTag.value || activeKeyword.value.trim()))

function syncQuery(next: { category?: string; tag?: string; q?: string; page?: number }) {
  const query: Record<string, string> = {}
  if (next.category) query.category = next.category
  if (next.tag) query.tag = next.tag
  if (next.q?.trim()) query.q = next.q.trim()
  if (next.page && next.page > 1) query.page = String(next.page)
  void router.replace({ path: '/', query })
}

function selectCategory(slug: string) {
  const nextCategory = activeCategory.value === slug ? '' : slug
  activeCategory.value = nextCategory
  page.value = 1
  syncQuery({ category: nextCategory, tag: activeTag.value, q: activeKeyword.value, page: 1 })
}

function selectTag(slug: string) {
  const nextTag = activeTag.value === slug ? '' : slug
  activeTag.value = nextTag
  page.value = 1
  syncQuery({ category: activeCategory.value, tag: nextTag, q: activeKeyword.value, page: 1 })
}

function clearFilters() {
  activeCategory.value = ''
  activeTag.value = ''
  activeKeyword.value = ''
  page.value = 1
  syncQuery({})
}

function handlePageChange(nextPage: number) {
  page.value = nextPage
  syncQuery({ category: activeCategory.value, tag: activeTag.value, q: activeKeyword.value, page: nextPage })
  if (import.meta.client) {
    document.getElementById('main-content')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

useSeoMeta({
  title: '神秘花园 - 游戏、兴趣与日常',
  description: '记录游戏体验、兴趣爱好、知识笔记和生活随想，偶尔分享一些技术内容。'
})
</script>

<template>
  <div>
    <!-- 1. 原版全宽沉浸式 Hero Banner（亮/暗静态壁纸 + 动态波浪） -->
    <HeroBanner
      title="神秘花园 · 晴空之下"
      subtitle="漫步夏日微风 · 记录游戏旅程 · 收藏喜欢的事物"
      height="lg"
      :show-wave="true"
    />

    <!-- 2. 原版双栏主体布局（左侧完整组件栏 + 右侧一行多列文章卡片网格，无随笔/笔记） -->
    <div id="main-content" class="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 scroll-mt-20">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        <!-- 2.1 左侧边栏（个人名片 + 实时时钟 + 专栏分类与糖果标签云 + 小站介绍） -->
        <aside class="lg:col-span-4 xl:col-span-3 space-y-5 lg:sticky lg:top-20">
          <!-- 个人名片 -->
          <ProfileCard />

          <!-- 实时时钟微件 -->
          <div class="md3-card p-5 space-y-3">
            <LiveClock />
          </div>

          <!-- 糖果色标签云微件（点击原地筛选右侧文章） -->
          <SidebarWidgets
            :active-tag="activeTag"
            @select-tag="selectTag"
          />
        </aside>

        <!-- 2.2 右侧主内容区（分类筛选头 + 多列文章卡片网格 + 分页） -->
        <main class="lg:col-span-8 xl:col-span-9 space-y-6">
          <!-- 头部控制栏：分类筛选 Tabs 与当前过滤状态 -->
          <div class="md3-card p-4 sm:p-5 space-y-3">
            <div class="flex items-center justify-between gap-4 flex-wrap">
              <div class="flex items-center gap-2">
                <BookOpen class="w-4 h-4 text-sky-500" />
                <h2 class="text-base font-bold tracking-tight text-slate-900 dark:text-white">
                  全部文章
                </h2>
                <span class="text-xs font-mono text-slate-400">
                  ({{ filteredArticles.length }})
                </span>
              </div>

              <!-- 分类药丸 Pills -->
              <div class="flex items-center gap-1.5 flex-wrap text-xs">
                <button
                  type="button"
                  :class="[
                    'px-3 py-1.5 rounded-full font-semibold transition-all duration-200 cursor-pointer',
                    !activeCategory
                      ? 'bg-sky-500 text-white shadow-xs'
                      : 'bg-sky-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-sky-100 dark:hover:bg-slate-700'
                  ]"
                  @click="selectCategory('')"
                >
                  全部 ({{ articles.length }})
                </button>
                <button
                  v-for="cat in categories"
                  :key="cat.slug"
                  type="button"
                  :class="[
                    'px-3 py-1.5 rounded-full font-semibold transition-all duration-200 cursor-pointer',
                    activeCategory === cat.slug
                      ? 'bg-sky-500 text-white shadow-xs'
                      : 'bg-sky-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-sky-100 dark:hover:bg-slate-700'
                  ]"
                  @click="selectCategory(cat.slug)"
                >
                  {{ cat.name }} ({{ cat.articleCount }})
                </button>
              </div>
            </div>

            <!-- 当前标签/关键词筛选指示条 -->
            <div
              v-if="hasActiveFilter"
              class="pt-2.5 border-t border-sky-100/60 dark:border-slate-800/80 flex items-center justify-between gap-3 flex-wrap text-xs"
            >
              <div class="flex items-center gap-2 flex-wrap text-slate-500 dark:text-slate-400">
                <span>当前筛选：</span>
                <span
                  v-if="activeTagName"
                  class="px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 font-semibold border border-rose-200/60 dark:border-rose-800/50"
                >
                  #{{ activeTagName }}
                </span>
                <span
                  v-if="activeKeyword.trim()"
                  class="px-2.5 py-0.5 rounded-full bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-300 font-semibold border border-sky-200/60 dark:border-sky-800/50"
                >
                  关键词：{{ activeKeyword }}
                </span>
              </div>

              <button
                type="button"
                class="inline-flex items-center gap-1 text-rose-500 hover:text-rose-600 font-medium transition-colors cursor-pointer"
                @click="clearFilters"
              >
                <X class="w-3.5 h-3.5" />
                <span>重置筛选</span>
              </button>
            </div>
          </div>

          <!-- 多列文章卡片网格（中屏 2 列 / 宽屏 3 列） -->
          <div v-if="pagedArticles.length > 0" class="space-y-6">
            <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              <ArticleCard
                v-for="(article, idx) in pagedArticles"
                :key="article.slug"
                :article="article"
                :index="(safePage - 1) * PAGE_SIZE + idx"
              />
            </div>

            <Pagination
              :page="safePage"
              :total-pages="totalPages"
              @update:page="handlePageChange"
            />
          </div>

          <!-- 空状态 -->
          <div v-else class="md3-card py-16 text-center space-y-3">
            <div class="w-12 h-12 rounded-2xl bg-sky-50 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
              <FileText class="w-6 h-6" />
            </div>
            <div class="text-sm font-semibold text-slate-700 dark:text-slate-300">
              没有匹配到符合条件的文章
            </div>
            <div class="text-xs text-slate-400">
              试试切换左侧或顶部的其他分类与标签
            </div>
            <div class="pt-1">
              <Button variant="outline" size="sm" @click="clearFilters">
                查看全部文章
              </Button>
            </div>
          </div>
        </main>
      </div>
    </div>
  </div>
</template>
