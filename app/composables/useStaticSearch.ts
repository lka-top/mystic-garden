import { ref, shallowRef } from 'vue'
import type { SearchIndexItem } from '~/types'

export interface StaticSearchHit {
  slug: string
  title: string
  snippet: string
  category: string
  tags: string[]
  date: string
  url: string
  score: number
}

const cachedItems = shallowRef<SearchIndexItem[] | null>(null)
let inflightLoad: Promise<SearchIndexItem[]> | null = null

/** 提取命中关键词附近的正文上下文片段 */
export function buildContextSnippet(source: string, query: string, maxLength = 76): string {
  if (!source) return ''
  const trimmed = query.trim()
  if (!trimmed) {
    return source.length > maxLength ? `${source.slice(0, maxLength)}…` : source
  }

  const tokens = trimmed.toLowerCase().split(/\s+/).filter(Boolean)
  const lower = source.toLowerCase()

  let hitIndex = lower.indexOf(trimmed.toLowerCase())
  let hitLength = trimmed.length

  if (hitIndex === -1) {
    for (const token of tokens) {
      const idx = lower.indexOf(token)
      if (idx !== -1) {
        hitIndex = idx
        hitLength = token.length
        break
      }
    }
  }

  if (hitIndex === -1) {
    return source.length > maxLength ? `${source.slice(0, maxLength)}…` : source
  }

  const start = Math.max(0, hitIndex - 20)
  const end = Math.min(source.length, hitIndex + hitLength + 44)
  const prefix = start > 0 ? '…' : ''
  const suffix = end < source.length ? '…' : ''
  return `${prefix}${source.slice(start, end)}${suffix}`
}

/** 在静态索引中执行本地多词加权检索 */
export function searchStaticItems(
  items: ReadonlyArray<SearchIndexItem>,
  query: string,
  limit = 12
): StaticSearchHit[] {
  const trimmed = query.trim()
  if (!trimmed) return []

  const lowerQuery = trimmed.toLowerCase()
  const tokens = lowerQuery.split(/\s+/).filter(Boolean)
  const hits: StaticSearchHit[] = []

  for (const item of items) {
    const titleLower = item.title.toLowerCase()
    const summaryLower = item.summary.toLowerCase()
    const categoryLower = item.category.toLowerCase()
    const tagsLower = item.tags.join(' ').toLowerCase()
    const contentLower = item.content.toLowerCase()
    const combined = `${titleLower}\n${categoryLower}\n${tagsLower}\n${summaryLower}\n${contentLower}`

    // 所有分词均需命中，保证多词精确收窄
    if (!tokens.every(token => combined.includes(token))) continue

    let score = 0
    if (titleLower.includes(lowerQuery)) score += 100
    if (tagsLower.includes(lowerQuery) || categoryLower.includes(lowerQuery)) score += 60
    if (summaryLower.includes(lowerQuery)) score += 40
    if (contentLower.includes(lowerQuery)) score += 20

    for (const token of tokens) {
      if (titleLower.includes(token)) score += 25
      if (tagsLower.includes(token) || categoryLower.includes(token)) score += 15
      if (summaryLower.includes(token)) score += 10
      if (contentLower.includes(token)) score += 5
    }

    const snippetSource = summaryLower.includes(tokens[0] || '')
      ? item.summary
      : contentLower.includes(tokens[0] || '')
        ? item.content
        : item.summary

    hits.push({
      slug: item.slug,
      title: item.title,
      snippet: buildContextSnippet(snippetSource, trimmed),
      category: item.category,
      tags: item.tags,
      date: item.createdAt.slice(0, 10),
      url: `/articles/${item.slug}`,
      score
    })
  }

  return hits.sort((a, b) => b.score - a.score).slice(0, limit)
}

/** 按需懒加载静态搜索索引（首次点击搜索框或按 Ctrl+K 时请求一次） */
export function useStaticSearch() {
  const loading = ref(false)
  const loadError = ref<string | null>(null)

  async function ensureIndexLoaded(): Promise<SearchIndexItem[]> {
    if (cachedItems.value) return cachedItems.value

    if (!inflightLoad) {
      loading.value = true
      loadError.value = null
      inflightLoad = fetch('/data/search-index.json')
        .then(async (response) => {
          if (!response.ok) {
            throw new Error(`索引加载失败 (HTTP ${response.status})`)
          }
          const data = (await response.json()) as SearchIndexItem[]
          cachedItems.value = data
          return data
        })
        .catch((error: unknown) => {
          loadError.value = error instanceof Error ? error.message : '搜索索引加载失败'
          inflightLoad = null
          return []
        })
        .finally(() => {
          loading.value = false
        })
    }

    return inflightLoad
  }

  async function search(query: string): Promise<StaticSearchHit[]> {
    if (!query.trim()) return []
    const items = await ensureIndexLoaded()
    return searchStaticItems(items, query)
  }

  return {
    loading,
    loadError,
    ensureIndexLoaded,
    search
  }
}
