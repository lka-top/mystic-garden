# AGENT 协同与开发规范（轻量静态版）

本项目当前 `main` 分支为「洛凯花园 (mystic-garden)」**纯静态轻量版**（Nuxt 3 SSG + Tailwind CSS + 本地 Markdown 构建期编译）。完整全栈架构（Spring Boot 4 + MySQL + Prisma + 后台/笔记/随笔/评论）完整归档在 `fullstack` 分支，严禁删除 `fullstack` 分支。

---

## 1. 项目结构

```text
├── content/articles/        # 本地 Markdown 文章源（YAML Frontmatter + 正文）
├── app/
│   ├── pages/
│   │   ├── index.vue        # 唯一主页（顶部静图横幅 + 左侧微件 + 右侧多列文章卡片）
│   │   └── articles/[slug].vue  # 文章阅读页（Shiki 预渲染正文 + 粘性 TOC + 上下篇）
│   ├── components/
│   │   ├── article/         # ArticleCard, MarkdownRenderer, TableOfContents
│   │   ├── layout/          # HeroBanner, Navbar, NavbarSearch, ProfileCard, SidebarWidgets, ThemeToggle, Footer
│   │   └── ui/              # Button, LiveClock, Pagination
│   ├── composables/         # useContent, useStaticSearch
│   ├── generated/           # 构建期自动生成（gitignored）
│   ├── layouts/default.vue  # 全局基础布局
│   └── assets/css/main.css  # Tailwind 全局样式、Shiki 双主题与提示容器样式
├── shared/types/            # TypeScript 类型与 Zod Frontmatter Schema
├── scripts/
│   ├── content-compiler.ts  # Markdown + Shiki + TOC + 搜索索引核心编译库
│   ├── build-content.ts     # 内容构建入口
│   ├── preview-static.mjs   # 零依赖本地静态预览服务
│   ├── export-mysql-to-md.sh# 宿主机旧 MySQL 一次性低内存导出脚本
│   └── upload-image.sh      # 本地配图同步至 /data/luokai-blog/uploads 脚本
├── deploy/                  # 宿主机原生 Nginx 配置、Certbot systemd timer 与迁移指南
├── tests/unit/              # Vitest 单元测试
└── .github/workflows/ci.yml # 云端构建静态产物 + rsync 部署工作流
```

---

## 2. 常用命令

```bash
pnpm content:build   # 编译 content/articles/*.md 为静态索引与 HTML
pnpm dev             # 本地开发服务器
pnpm generate        # 生成纯静态产物至 .output/public
pnpm preview         # 启动本地 1:1 静态预览 (http://127.0.0.1:3000)
pnpm lint            # ESLint 检查
pnpm typecheck       # TypeScript 严格检查
pnpm test            # Vitest 单元测试
```

---

## 3. 代码与协作红线

1. **零后端依赖原则**：轻量版严禁引入数据库驱动、服务端运行时或重型客户端解析器（如 `prisma`、`md-editor-v3`、`oh-my-live2d`）；宿主机仅运行原生 Nginx（常驻内存 ≤ 15 MiB）。
2. **类型严格**：禁止使用 `any`；Frontmatter 与静态数据结构统一通过 `shared/types/index.ts` 与 Zod 校验维护。
3. **先读后改 & 改动验证**：修改代码前先阅读上下文，改动后必须确认 `pnpm lint`、`pnpm typecheck`、`pnpm test` 与 `pnpm generate` 全部通过。
4. **纯讨论不擅自改代码**：用户仅做技术探讨或咨询时，不提前编辑文件，先对齐需求并附带准确链接。
