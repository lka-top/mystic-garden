---
slug: obsidian-markdown-workflow
title: 用本地 Markdown 写博客：一套十年后依然可读的纯文本约定
summary: 不再被富文本编辑器和数据库格式绑架，用最朴素的 YAML Frontmatter、相对清晰的文件命名与外链图床目录管理全部文章。
category: 工具效率
categorySlug: workflow
tags:
  - Obsidian
  - Markdown
  - 写作
isPinned: false
createdAt: 2026-12-14T11:15:00+08:00
---

## 为什么纯文本是最长寿的格式？

网页后台编辑器随时可能更换，数据库表结构隔两年就会重构，但一个普通的 `.md` 文件在十年前能打开，十年后用任何记事本依然能完整阅读。

## 一篇标准文章的最小 Frontmatter

每次新建文章时，只需要在 `content/articles/` 下放一个以英文或短横线命名的 `.md` 文件：

```yaml
---
slug: my-new-post
title: 文章标题
summary: 一两句话概括这篇内容
category: 游戏随笔
tags:
  - 任天堂
  - 日常
isPinned: false
createdAt: 2026-12-29T10:00:00+08:00
---
```

::: warning 关于配图体积
历史图片与新配图统一放在服务器的 `/data/luokai-blog/uploads/` 目录中，不直接提交到 Git 仓库，既能保持仓库拉取飞快，也能让 Nginx 直接对图片启用长效缓存。
:::

## 发布只需两步

1. 本地写完并运行 `pnpm dev` 确认排版与深浅色效果；
2. `git push` 推送到 `main`，等待 GitHub Actions 在 30 秒内完成静态构建与增量同步。
