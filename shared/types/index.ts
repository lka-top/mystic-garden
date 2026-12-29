import { z } from 'zod'

/** 文章目录大纲条目 */
export interface TocItem {
  id: string
  text: string
  level: number
}

/** 文章分类（聚合统计） */
export interface CategorySummary {
  name: string
  slug: string
  articleCount: number
}

/** 文章标签（聚合统计） */
export interface TagSummary {
  name: string
  slug: string
  articleCount: number
}

/** 文章摘要元数据（用于首页卡片、筛选、分页及上下篇导航，不含正文 HTML） */
export interface ArticleSummary {
  slug: string
  title: string
  summary: string
  category: {
    name: string
    slug: string
  } | null
  tags: Array<{
    name: string
    slug: string
  }>
  coverImage: string | null
  isPinned: boolean
  author: string
  readingTime: number
  wordCount: number
  createdAt: string
  updatedAt: string
}

/** 单篇文章完整静态编译产物 */
export interface ArticleDetail extends ArticleSummary {
  html: string
  toc: TocItem[]
}

/** 构建期汇总索引 */
export interface ContentIndex {
  generatedAt: string
  totalArticles: number
  articles: ArticleSummary[]
  categories: CategorySummary[]
  tags: TagSummary[]
}

/** 静态站内搜索条目（存放在 public/data/search-index.json，首次搜索按需懒加载） */
export interface SearchIndexItem {
  slug: string
  title: string
  summary: string
  category: string
  tags: string[]
  createdAt: string
  content: string
}

/** Markdown 文章 Frontmatter 严格校验 Schema */
export const ArticleFrontmatterSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .regex(/^[a-zA-Z0-9\u4e00-\u9fa5_-]+$/, 'slug 仅支持字母、数字、中文、下划线与短横线')
    .optional(),
  title: z.string().trim().min(1, '文章标题不能为空').max(200),
  summary: z.string().trim().max(500).optional().default(''),
  category: z.string().trim().min(1).max(50).optional(),
  categorySlug: z.string().trim().min(1).max(60).optional(),
  tags: z
    .union([z.array(z.string().trim().min(1)), z.string().trim()])
    .optional()
    .transform((value) => {
      if (!value) return []
      const rawList = Array.isArray(value) ? value : value.split(',')
      return [...new Set(rawList.map(item => item.trim()).filter(Boolean))]
    }),
  coverImage: z.string().trim().min(1).nullable().optional().default(null),
  isPinned: z.boolean().optional().default(false),
  draft: z.boolean().optional().default(false),
  author: z.string().trim().min(1).max(50).optional().default('lka'),
  createdAt: z.union([z.string().trim().min(1), z.date()]),
  updatedAt: z.union([z.string().trim().min(1), z.date()]).optional(),
  readingTime: z.number().int().positive().max(600).optional()
})

export type ArticleFrontmatter = z.infer<typeof ArticleFrontmatterSchema>
