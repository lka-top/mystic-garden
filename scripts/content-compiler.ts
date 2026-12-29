import matter from 'gray-matter'
import MarkdownIt, { type PluginWithParams } from 'markdown-it'
import anchor from 'markdown-it-anchor'
import container from 'markdown-it-container'
import taskLists from 'markdown-it-task-lists'
import Shiki from '@shikijs/markdown-it'
import type Token from 'markdown-it/lib/token.mjs'
import {
  ArticleFrontmatterSchema,
  type ArticleDetail,
  type ArticleSummary,
  type CategorySummary,
  type ContentIndex,
  type SearchIndexItem,
  type TagSummary,
  type TocItem
} from '../shared/types'

export interface RawMarkdownFile {
  filePath: string
  fileName: string
  raw: string
}

export interface CompiledContentBundle {
  index: ContentIndex
  details: ArticleDetail[]
  searchIndex: SearchIndexItem[]
  routes: string[]
}

const CALLOUT_TYPES = [
  { name: 'tip', defaultTitle: '提示' },
  { name: 'info', defaultTitle: '说明' },
  { name: 'warning', defaultTitle: '注意' },
  { name: 'danger', defaultTitle: '警示' }
] as const

/** 将标题或名称规范化为稳定 URL / 锚点 slug（保留中文） */
export function slugifyText(value: string): string {
  const normalized = value
    .toLowerCase()
    .trim()
    .replace(/[^\w\u4e00-\u9fa5-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
  return normalized || 'section'
}

/** 剥离 Markdown 语法，提取用于摘要、字数统计与全文搜索的纯文本 */
export function stripMarkdown(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, (block) => {
      // 保留代码内可检索关键词，去掉围栏与多余空白
      return block.replace(/^```[^\n]*\n?/, ' ').replace(/```$/, ' ')
    })
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^:::.*$/gm, '')
    .replace(/^[#>*\-\s]+/gm, '')
    .replace(/[*_~|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** 统计中英混合字数与预计阅读时间（分钟） */
export function calculateReadingMetrics(markdown: string): { wordCount: number; readingTime: number } {
  const plain = stripMarkdown(markdown)
  const cjkMatches = plain.match(/[\u4e00-\u9fa5]/g) || []
  const latinMatches = plain
    .replace(/[\u4e00-\u9fa5]/g, ' ')
    .match(/[a-zA-Z0-9_]+/g) || []

  const wordCount = cjkMatches.length + latinMatches.length
  const readingTime = Math.max(1, Math.ceil(cjkMatches.length / 300 + latinMatches.length / 200))
  return { wordCount, readingTime }
}

function normalizeIsoDate(input: string | Date, fieldName: string, filePath: string): string {
  const date = input instanceof Date ? input : new Date(input)
  if (Number.isNaN(date.getTime())) {
    throw new Error(`文章 ${filePath} 的 ${fieldName} 日期格式无效: ${String(input)}`)
  }
  return date.toISOString()
}

function extractFallbackSummary(plainText: string, title: string): string {
  if (!plainText) return title
  return plainText.length > 140 ? `${plainText.slice(0, 140)}…` : plainText
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** 创建带 Shiki 亮暗双主题高亮与 TOC 回调的 markdown-it 渲染器 */
export async function createMarkdownRenderer(onHeading?: (item: TocItem) => void): Promise<MarkdownIt> {
  const md = new MarkdownIt({
    html: true,
    linkify: true,
    typographer: true
  })

  md.use(
    await Shiki({
      themes: {
        light: 'github-light',
        dark: 'github-dark'
      },
      langs: [
        'ts',
        'tsx',
        'js',
        'jsx',
        'vue',
        'html',
        'css',
        'scss',
        'json',
        'yaml',
        'bash',
        'sh',
        'nginx',
        'sql',
        'java',
        'python',
        'go',
        'rust',
        'dockerfile',
        'diff',
        'markdown',
        'ini',
        'toml',
        'xml',
        'log'
      ],
      fallbackLanguage: 'log'
    })
  )

  md.use(anchor, {
    level: [1, 2, 3],
    slugify: slugifyText,
    callback(token: Token, info: { slug: string; title: string }) {
      if (!onHeading) return
      const level = Number(token.tag.slice(1))
      if (level >= 1 && level <= 3 && info.title.trim()) {
        onHeading({
          id: info.slug,
          text: info.title.trim(),
          level
        })
      }
    }
  })

  md.use(taskLists, {
    enabled: false,
    label: true
  })

  const containerPlugin = container as unknown as PluginWithParams
  for (const callout of CALLOUT_TYPES) {
    md.use(containerPlugin, callout.name, {
      render(tokens: Token[], idx: number) {
        const token = tokens[idx]
        if (!token) return ''
        if (token.nesting === 1) {
          const customTitle = token.info.trim().slice(callout.name.length).trim()
          const title = escapeHtml(customTitle || callout.defaultTitle)
          return `<div class="callout callout-${callout.name}"><p class="callout-title">${title}</p>\n`
        }
        return '</div>\n'
      }
    })
  }

  // 所有 Markdown 内嵌图片自动附加懒加载属性，外链默认安全打开
  const defaultImageRender = md.renderer.rules.image
  md.renderer.rules.image = (tokens, idx, options, env, self) => {
    const token = tokens[idx]
    if (token) {
      token.attrSet('loading', 'lazy')
      token.attrSet('decoding', 'async')
    }
    return defaultImageRender
      ? defaultImageRender(tokens, idx, options, env, self)
      : self.renderToken(tokens, idx, options)
  }

  const defaultLinkOpen = md.renderer.rules.link_open
  md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
    const token = tokens[idx]
    const href = token?.attrGet('href') || ''
    if (token && /^https?:\/\//i.test(href)) {
      token.attrSet('target', '_blank')
      token.attrSet('rel', 'noopener noreferrer')
    }
    return defaultLinkOpen
      ? defaultLinkOpen(tokens, idx, options, env, self)
      : self.renderToken(tokens, idx, options)
  }

  return md
}

/** 批量编译所有 Markdown 文章为静态产物（元数据、详情 HTML/TOC、搜索索引与预渲染路由） */
export async function compileArticles(files: ReadonlyArray<RawMarkdownFile>): Promise<CompiledContentBundle> {
  let activeToc: TocItem[] = []
  const md = await createMarkdownRenderer((item) => {
    activeToc.push(item)
  })

  const details: ArticleDetail[] = []
  const searchIndex: SearchIndexItem[] = []
  const seenSlugs = new Set<string>()
  const categoryMap = new Map<string, CategorySummary>()
  const tagMap = new Map<string, TagSummary>()

  for (const file of files) {
    const parsed = matter(file.raw)
    const result = ArticleFrontmatterSchema.safeParse(parsed.data)
    if (!result.success) {
      const issues = result.error.issues.map(issue => `${issue.path.join('.') || 'root'}: ${issue.message}`).join('; ')
      throw new Error(`文章 Frontmatter 校验失败 (${file.filePath}): ${issues}`)
    }

    const fm = result.data
    if (fm.draft) continue

    const baseName = file.fileName.replace(/\.(?:md|markdown)$/i, '')
    const slug = fm.slug || slugifyText(baseName)
    if (seenSlugs.has(slug)) {
      throw new Error(`发现重复的文章 slug "${slug}" (${file.filePath})`)
    }
    seenSlugs.add(slug)

    const body = parsed.content.trim()
    activeToc = []
    const html = md.render(body)
    const toc = [...activeToc]

    const plainText = stripMarkdown(body)
    const metrics = calculateReadingMetrics(body)
    const createdAt = normalizeIsoDate(fm.createdAt, 'createdAt', file.filePath)
    const updatedAt = fm.updatedAt ? normalizeIsoDate(fm.updatedAt, 'updatedAt', file.filePath) : createdAt
    const summary = fm.summary || extractFallbackSummary(plainText, fm.title)

    const category = fm.category
      ? {
          name: fm.category,
          slug: fm.categorySlug ? slugifyText(fm.categorySlug) : slugifyText(fm.category)
        }
      : null

    const tags = fm.tags.map(name => ({
      name,
      slug: slugifyText(name)
    }))

    if (category) {
      const existing = categoryMap.get(category.slug)
      if (existing) {
        existing.articleCount += 1
      } else {
        categoryMap.set(category.slug, {
          name: category.name,
          slug: category.slug,
          articleCount: 1
        })
      }
    }

    for (const tag of tags) {
      const existing = tagMap.get(tag.slug)
      if (existing) {
        existing.articleCount += 1
      } else {
        tagMap.set(tag.slug, {
          name: tag.name,
          slug: tag.slug,
          articleCount: 1
        })
      }
    }

    const detail: ArticleDetail = {
      slug,
      title: fm.title,
      summary,
      category,
      tags,
      coverImage: fm.coverImage,
      isPinned: fm.isPinned,
      author: fm.author,
      readingTime: fm.readingTime ?? metrics.readingTime,
      wordCount: metrics.wordCount,
      createdAt,
      updatedAt,
      html,
      toc
    }
    details.push(detail)

    searchIndex.push({
      slug,
      title: fm.title,
      summary,
      category: category?.name || '随笔文章',
      tags: tags.map(t => t.name),
      createdAt,
      // 保留完整纯文本用于上下文片段命中，单篇上限 15,000 字符防止索引膨胀
      content: plainText.slice(0, 15_000)
    })
  }

  // 统一排序：置顶优先，其次按创建时间倒序
  details.sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  })

  const orderMap = new Map(details.map((item, idx) => [item.slug, idx]))
  searchIndex.sort((a, b) => (orderMap.get(a.slug) ?? 0) - (orderMap.get(b.slug) ?? 0))

  const articles: ArticleSummary[] = details.map(({ html: _html, toc: _toc, ...meta }) => meta)
  const categories = [...categoryMap.values()].sort((a, b) => b.articleCount - a.articleCount || a.name.localeCompare(b.name, 'zh-CN'))
  const tags = [...tagMap.values()].sort((a, b) => b.articleCount - a.articleCount || a.name.localeCompare(b.name, 'zh-CN'))

  return {
    index: {
      generatedAt: new Date().toISOString(),
      totalArticles: articles.length,
      articles,
      categories,
      tags
    },
    details,
    searchIndex,
    routes: ['/', ...articles.map(article => `/articles/${article.slug}`)]
  }
}

/** 生成静态 sitemap.xml */
export function generateSitemapXml(siteUrl: string, articles: ReadonlyArray<ArticleSummary>): string {
  const baseUrl = siteUrl.replace(/\/+$/, '')
  const latestUpdate = articles[0]?.updatedAt || new Date().toISOString()

  const urls = [
    `  <url>\n    <loc>${baseUrl}/</loc>\n    <lastmod>${latestUpdate}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>`,
    ...articles.map(
      article =>
        `  <url>\n    <loc>${baseUrl}/articles/${encodeURIComponent(article.slug)}</loc>\n    <lastmod>${article.updatedAt}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.8</priority>\n  </url>`
    )
  ]

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
}
