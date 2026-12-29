import { describe, expect, it } from 'vitest'
import {
  calculateReadingMetrics,
  compileArticles,
  generateSitemapXml,
  slugifyText
} from '../../scripts/content-compiler'
import { searchStaticItems } from '~/composables/useStaticSearch'

describe('content-compiler', () => {
  it('规范化中文与英文标题为稳定 slug', () => {
    expect(slugifyText('Hello World!')).toBe('hello-world')
    expect(slugifyText('神秘花园 轻量重构')).toBe('神秘花园-轻量重构')
  })

  it('按置顶与时间排序编译文章，并跳过草稿与生成 TOC/Shiki 高亮', async () => {
    const bundle = await compileArticles([
      {
        filePath: 'content/articles/old-post.md',
        fileName: 'old-post.md',
        raw: `---
title: 旧文章
category: 随笔
tags: [Vue, Nuxt]
createdAt: 2025-01-01T10:00:00+08:00
---

## 第一节

正文内容

\`\`\`ts
const x: number = 1
\`\`\`
`
      },
      {
        filePath: 'content/articles/pinned-post.md',
        fileName: 'pinned-post.md',
        raw: `---
slug: custom-pinned
title: 置顶文章
isPinned: true
createdAt: 2024-06-01T10:00:00+08:00
---

## 概览

### 细节说明
`
      },
      {
        filePath: 'content/articles/draft-post.md',
        fileName: 'draft-post.md',
        raw: `---
title: 草稿不应输出
draft: true
createdAt: 2026-01-01T10:00:00+08:00
---

草稿正文
`
      }
    ])

    expect(bundle.index.totalArticles).toBe(2)
    expect(bundle.index.articles.map(a => a.slug)).toEqual(['custom-pinned', 'old-post'])
    expect(bundle.routes).toEqual(['/', '/articles/custom-pinned', '/articles/old-post'])

    const oldDetail = bundle.details.find(d => d.slug === 'old-post')
    expect(oldDetail?.toc).toEqual([{ id: '第一节', text: '第一节', level: 2 }])
    expect(oldDetail?.html).toContain('class="shiki')
    expect(oldDetail?.html).toContain('id="第一节"')
  })

  it('发现重复 slug 时抛出清晰错误', async () => {
    const sample = `---
slug: same-slug
title: 标题
createdAt: 2025-01-01
---
正文
`
    await expect(
      compileArticles([
        { filePath: 'a.md', fileName: 'a.md', raw: sample },
        { filePath: 'b.md', fileName: 'b.md', raw: sample }
      ])
    ).rejects.toThrow('重复的文章 slug')
  })

  it('正确计算中英文阅读时长与生成 sitemap', () => {
    const metrics = calculateReadingMetrics('这是一段中文测试文本'.repeat(40))
    expect(metrics.wordCount).toBeGreaterThan(300)
    expect(metrics.readingTime).toBeGreaterThanOrEqual(2)

    const xml = generateSitemapXml('https://mysgarden.top/', [
      {
        slug: 'hello-world',
        title: 'Hello',
        summary: 'Summary',
        category: null,
        tags: [],
        coverImage: null,
        isPinned: false,
        author: 'lka',
        readingTime: 1,
        wordCount: 50,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-02T00:00:00.000Z'
      }
    ])
    expect(xml).toContain('<loc>https://mysgarden.top/</loc>')
    expect(xml).toContain('<loc>https://mysgarden.top/articles/hello-world</loc>')
  })
})

describe('useStaticSearch', () => {
  it('按标题、标签与正文权重返回匹配结果并生成上下文片段', () => {
    const hits = searchStaticItems(
      [
        {
          slug: 'nginx-tuning',
          title: 'Nginx 静态站调优',
          summary: '在低配服务器上运行轻量静态站',
          category: '折腾记录',
          tags: ['Nginx', 'Linux'],
          createdAt: '2026-12-25T00:00:00.000Z',
          content: '这里详细记录了宿主机原生 Nginx 与 Certbot 自动续期的全部配置。'
        },
        {
          slug: 'zelda-notes',
          title: '开放世界随笔',
          summary: '关于留白与探索感',
          category: '游戏随笔',
          tags: ['开放世界'],
          createdAt: '2026-12-20T00:00:00.000Z',
          content: '偶尔在服务器上折腾完 Nginx 之后会玩一会游戏放松。'
        }
      ],
      'Nginx'
    )

    expect(hits).toHaveLength(2)
    expect(hits[0]?.slug).toBe('nginx-tuning')
    expect(hits[1]?.snippet).toContain('Nginx')
  })
})
