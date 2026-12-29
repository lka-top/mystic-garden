<script setup lang="ts">
import { computed } from 'vue'
import { Calendar, Clock, ArrowLeft, ArrowRight, FileText } from 'lucide-vue-next'
import dayjs from 'dayjs'
import { loadArticleBySlug, getAdjacentArticles } from '~/composables/useContent'
import MarkdownRenderer from '~/components/article/MarkdownRenderer.vue'
import TableOfContents from '~/components/article/TableOfContents.vue'
import HeroBanner from '~/components/layout/HeroBanner.vue'
import ProfileCard from '~/components/layout/ProfileCard.vue'

const route = useRoute()
const slug = computed(() => {
  const param = route.params.slug
  return Array.isArray(param) ? (param[0] || '') : String(param || '')
})

const { data: articleData } = await useAsyncData(
  () => `article-${slug.value}`,
  () => loadArticleBySlug(slug.value),
  { watch: [slug] }
)

if (!articleData.value) {
  throw createError({
    statusCode: 404,
    statusMessage: '抱歉，文章不存在或尚未发布'
  })
}

const article = computed(() => articleData.value!)
const hasToc = computed(() => article.value.toc.length > 0)
const adjacent = computed(() => getAdjacentArticles(article.value.slug))

const config = useRuntimeConfig()
const siteUrl = String(config.public.siteUrl || 'https://mysgarden.top').replace(/\/+$/, '')

useSeoMeta({
  title: () => article.value.title,
  description: () => article.value.summary,
  ogTitle: () => article.value.title,
  ogDescription: () => article.value.summary,
  ogImage: () => article.value.coverImage || undefined,
  ogType: 'article'
})

useHead(() => ({
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: article.value.title,
        description: article.value.summary,
        image: article.value.coverImage ? [article.value.coverImage] : [],
        datePublished: article.value.createdAt,
        dateModified: article.value.updatedAt || article.value.createdAt,
        author: {
          '@type': 'Person',
          name: article.value.author || config.public.authorName || 'lka'
        },
        publisher: {
          '@type': 'Organization',
          name: config.public.siteName || '神秘花园',
          logo: {
            '@type': 'ImageObject',
            url: `${siteUrl}/favicon.png`
          }
        },
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': `${siteUrl}/articles/${article.value.slug}`
        }
      })
    }
  ]
}))
</script>

<template>
  <div>
    <!-- 1. 顶部文章横幅（有封面则使用封面，无封面优雅回退主题壁纸） -->
    <HeroBanner
      :title="article.title"
      :subtitle="article.summary || `${dayjs(article.createdAt).format('YYYY-MM-DD')} · ${article.readingTime} 分钟阅读`"
      :bg-image="article.coverImage || undefined"
      height="md"
      :show-wave="true"
    />

    <!-- 2. 元信息条 + 正文 + 可选粘性目录 -->
    <div
      :class="[
        'mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-6',
        hasToc ? 'max-w-6xl' : 'max-w-4xl'
      ]"
    >
      <div class="md3-card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <NuxtLink
          to="/"
          class="inline-flex items-center gap-1.5 text-xs font-bold text-sky-600 dark:text-sky-400 hover:text-rose-500 dark:hover:text-rose-400 transition-colors"
        >
          <ArrowLeft class="w-3.5 h-3.5" />
          <span>返回全部文章</span>
        </NuxtLink>

        <div class="flex flex-wrap items-center gap-2">
          <NuxtLink
            v-if="article.category"
            :to="{ path: '/', query: { category: article.category.slug } }"
            class="px-3 py-1 rounded-full text-xs font-bold bg-gradient-to-r from-sky-500 to-rose-400 text-white shadow-xs hover:opacity-90 transition-opacity"
          >
            {{ article.category.name }}
          </NuxtLink>

          <NuxtLink
            v-for="tag in article.tags"
            :key="tag.slug"
            :to="{ path: '/', query: { tag: tag.slug } }"
            class="px-2.5 py-0.5 rounded-full text-xs font-medium bg-sky-50 dark:bg-slate-800 text-sky-700 dark:text-sky-300 border border-sky-100 dark:border-slate-700 hover:border-sky-400 transition-colors"
          >
            #{{ tag.name }}
          </NuxtLink>
        </div>

        <div class="flex items-center gap-3.5 text-xs text-slate-400 font-mono flex-wrap">
          <span class="flex items-center gap-1">
            <Calendar class="w-3.5 h-3.5 text-sky-500" />
            {{ dayjs(article.createdAt).format('YYYY-MM-DD') }}
          </span>
          <span class="flex items-center gap-1">
            <Clock class="w-3.5 h-3.5 text-rose-400" />
            {{ article.readingTime }} 分钟
          </span>
          <span class="hidden sm:flex items-center gap-1">
            <FileText class="w-3.5 h-3.5 text-slate-400" />
            {{ article.wordCount }} 字
          </span>
        </div>
      </div>

      <div :class="hasToc ? 'grid grid-cols-1 lg:grid-cols-12 gap-8 items-start' : 'space-y-6'">
        <article :class="hasToc ? 'lg:col-span-8 space-y-6 min-w-0' : 'space-y-6'">
          <div class="md3-card p-6 sm:p-10 overflow-x-hidden">
            <MarkdownRenderer :html="article.html" />
          </div>

          <nav
            v-if="adjacent.prev || adjacent.next"
            class="grid grid-cols-1 sm:grid-cols-2 gap-4"
            aria-label="相邻文章"
          >
            <NuxtLink
              v-if="adjacent.prev"
              :to="`/articles/${adjacent.prev.slug}`"
              class="md3-card p-4 sm:p-5 group flex flex-col gap-1.5 hover:-translate-y-0.5 transition-all"
            >
              <span class="inline-flex items-center gap-1 text-[11px] font-mono text-slate-400">
                <ArrowLeft class="w-3 h-3 text-sky-500" />
                上一篇
              </span>
              <span class="text-sm font-bold text-slate-800 dark:text-slate-100 group-hover:text-sky-600 dark:group-hover:text-sky-400 line-clamp-1 transition-colors">
                {{ adjacent.prev.title }}
              </span>
            </NuxtLink>
            <div v-else class="hidden sm:block" />

            <NuxtLink
              v-if="adjacent.next"
              :to="`/articles/${adjacent.next.slug}`"
              class="md3-card p-4 sm:p-5 group flex flex-col items-end text-right gap-1.5 hover:-translate-y-0.5 transition-all"
            >
              <span class="inline-flex items-center gap-1 text-[11px] font-mono text-slate-400">
                下一篇
                <ArrowRight class="w-3 h-3 text-sky-500" />
              </span>
              <span class="text-sm font-bold text-slate-800 dark:text-slate-100 group-hover:text-sky-600 dark:group-hover:text-sky-400 line-clamp-1 transition-colors">
                {{ adjacent.next.title }}
              </span>
            </NuxtLink>
          </nav>
        </article>

        <aside v-if="hasToc" class="hidden lg:block lg:col-span-4 space-y-6 lg:sticky lg:top-20">
          <TableOfContents :items="article.toc" />
          <ProfileCard />
        </aside>
      </div>
    </div>
  </div>
</template>
