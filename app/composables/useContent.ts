import rawContentIndex from '~/generated/content-index.json'
import { articleLoaders } from '~/generated/article-loaders'
import type { ArticleDetail, ArticleSummary, ContentIndex } from '~/types'

const contentIndex = rawContentIndex as ContentIndex

/** 获取构建期生成的全站文章元数据、分类与标签汇总 */
export function useContentIndex(): ContentIndex {
  return contentIndex
}

/** 按 slug 懒加载单篇文章完整编译产物（HTML + TOC） */
export async function loadArticleBySlug(slug: string): Promise<ArticleDetail | null> {
  const loader = articleLoaders[slug]
  if (!loader) return null
  const mod = await loader()
  return mod.default
}

/** 获取当前文章的上一篇 / 下一篇（按首页展示顺序） */
export function getAdjacentArticles(slug: string): {
  prev: ArticleSummary | null
  next: ArticleSummary | null
} {
  const list = contentIndex.articles
  const currentIndex = list.findIndex(item => item.slug === slug)
  if (currentIndex === -1) {
    return { prev: null, next: null }
  }
  return {
    prev: currentIndex > 0 ? (list[currentIndex - 1] ?? null) : null,
    next: currentIndex < list.length - 1 ? (list[currentIndex + 1] ?? null) : null
  }
}
