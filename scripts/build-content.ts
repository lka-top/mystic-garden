import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { compileArticles, generateSitemapXml, type RawMarkdownFile } from './content-compiler'

const rootDir = fileURLToPath(new URL('..', import.meta.url))
const contentDir = path.join(rootDir, 'content', 'articles')
const generatedDir = path.join(rootDir, 'app', 'generated')
const generatedArticlesDir = path.join(generatedDir, 'articles')
const publicDataDir = path.join(rootDir, 'public', 'data')
const publicSitemapPath = path.join(rootDir, 'public', 'sitemap.xml')

function collectMarkdownFiles(dir: string): RawMarkdownFile[] {
  if (!fs.existsSync(dir)) return []

  const results: RawMarkdownFile[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name.startsWith('_')) continue
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      results.push(...collectMarkdownFiles(fullPath))
      continue
    }
    if (!entry.isFile() || !/\.(?:md|markdown)$/i.test(entry.name)) continue
    results.push({
      filePath: path.relative(rootDir, fullPath).split(path.sep).join('/'),
      fileName: entry.name,
      raw: fs.readFileSync(fullPath, 'utf8')
    })
  }

  return results.sort((a, b) => a.filePath.localeCompare(b.filePath))
}

function writeJson(filePath: string, data: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
}

export async function buildContent(): Promise<void> {
  const startedAt = Date.now()
  const markdownFiles = collectMarkdownFiles(contentDir)
  const bundle = await compileArticles(markdownFiles)

  // 清理旧的生成文件，避免删除文章后残留脏数据
  fs.rmSync(generatedArticlesDir, { recursive: true, force: true })
  fs.mkdirSync(generatedArticlesDir, { recursive: true })
  fs.mkdirSync(publicDataDir, { recursive: true })

  // 1. 写入首页及列表页所需的轻量元数据索引
  writeJson(path.join(generatedDir, 'content-index.json'), bundle.index)

  // 2. 写入需要预渲染的静态路由表
  writeJson(path.join(generatedDir, 'routes.json'), bundle.routes)

  // 3. 每篇文章写入独立 JSON，供 Vite 自动按文章拆包懒加载
  for (const detail of bundle.details) {
    writeJson(path.join(generatedArticlesDir, `${detail.slug}.json`), detail)
  }

  // 4. 生成强类型动态 import 映射，保证 SSG/dev/客户端导航零 API 依赖
  const loaderEntries = bundle.details
    .map(detail => `  ${JSON.stringify(detail.slug)}: () => import(${JSON.stringify(`./articles/${detail.slug}.json`)})`)
    .join(',\n')

  const loadersModule = `// 本文件由 scripts/build-content.ts 自动生成，请勿手动编辑
import type { ArticleDetail } from '~/types'

export const articleLoaders: Record<string, () => Promise<{ default: ArticleDetail }>> = {
${loaderEntries}
}
`
  fs.writeFileSync(path.join(generatedDir, 'article-loaders.ts'), loadersModule, 'utf8')

  // 5. 写入按需懒加载的站内全文搜索索引（不打进首屏 JS）
  fs.writeFileSync(
    path.join(publicDataDir, 'search-index.json'),
    JSON.stringify(bundle.searchIndex),
    'utf8'
  )

  // 6. 生成静态 sitemap.xml
  const siteUrl = process.env.NUXT_PUBLIC_SITE_URL || 'https://mysgarden.top'
  fs.writeFileSync(publicSitemapPath, generateSitemapXml(siteUrl, bundle.index.articles), 'utf8')

  const elapsed = Date.now() - startedAt
  console.log(
    `[content] 已编译 ${bundle.index.totalArticles} 篇文章（${bundle.index.categories.length} 分类 / ${bundle.index.tags.length} 标签），耗时 ${elapsed}ms`
  )
}

const isDirectExecution = process.argv[1]
  ? path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))
  : false

if (isDirectExecution) {
  buildContent().catch((error: unknown) => {
    console.error('[content] 编译失败:', error)
    process.exit(1)
  })
}
