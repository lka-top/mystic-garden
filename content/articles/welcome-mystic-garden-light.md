---
slug: welcome-mystic-garden-light
title: 神秘花园轻量重构记：告别 800MB 内存占用，回归纯粹阅读
summary: 从 MySQL + Spring Boot + Nuxt SSR 的重型全栈，彻底瘦身为纯静态单页卡片流与本地 Markdown 发布，宿主机常驻内存从 825 MiB 压缩至 10 MiB 以内。
category: 折腾记录
categorySlug: dev-notes
tags:
  - Nuxt 3
  - SSG
  - 架构瘦身
coverImage: /images/banner-light.webp
isPinned: true
createdAt: 2026-12-28T20:00:00+08:00
updatedAt: 2026-12-29T00:30:00+08:00
---

## 为什么要给个人博客彻底瘦身？

在一台 `2C / 1.6 GiB` 的轻量应用服务器上，个人博客最核心的价值其实只有一件事：**稳定、快速地把写好的文字呈现在读者面前**。

过去为了“一步到位”，栈里同时运行着 MySQL 8.0、Spring Boot、Nuxt 3 SSR、Nginx 与 Certbot 五个容器，光常驻内存就吃掉 800+ MiB。为了把宿主机资源稳妥留给其他常驻服务，这次将线上版切换为**纯静态 Nuxt 3 SSG**，完整全栈代码则另存 `fullstack` 分支保留。

::: tip 静态化的核心体验变化
- **零后端进程**：线上只留宿主机原生 Nginx 直出静态 HTML 与历史 `/uploads/` 图片。
- **构建期高亮**：Markdown 与 Shiki 代码高亮在 CI 构建时完成，文章首屏 0ms 直接呈现正文。
- **极简单页结构**：全站收束为「一页文章卡片流 + 文章阅读页」，打开即阅读。
:::

## 构建期静态编译流水线

所有文章都以标准 Frontmatter Markdown 存放在 `content/articles/` 中，每次执行 `pnpm generate` 时自动完成以下工作：

- [x] 通过 Zod 校验每篇文章的 Frontmatter 字段
- [x] 使用 `markdown-it` + `Shiki` 输出亮/暗双主题零 JS 代码块
- [x] 自动抽取多级标题大纲（TOC）并与正文锚点精准对齐
- [x] 输出按需懒加载的静态搜索索引 `/data/search-index.json`

下面是一段构建期读取与类型校验示例：

```ts
import { ArticleFrontmatterSchema } from '~/types'

export function validateArticle(rawMeta: unknown) {
  const parsed = ArticleFrontmatterSchema.safeParse(rawMeta)
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map(i => i.message).join('; '))
  }
  return parsed.data
}
```

## 宿主机内存前后对比

| 运行组件 | 重构前（全栈容器） | 重构后（纯静态版） |
| :--- | :---: | :---: |
| 数据库（MySQL 8.0） | ~395 MiB | **0 MiB（已移除）** |
| 后端（Spring Boot JVM） | ~400 MiB | **0 MiB（已移除）** |
| 前端运行时（Nuxt SSR） | ~62 MiB | **0 MiB（纯静态 HTML）** |
| Web 服务（Nginx） | ~10 MiB | **~8 MiB（宿主机原生）** |

> 少即是多。把复杂度留在本地与 GitHub Actions 构建阶段，把安静与流畅留给服务器和读者。
