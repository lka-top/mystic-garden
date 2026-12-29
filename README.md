# 洛凯花园 (Mystic Garden · 轻量静态版)

基于 **Nuxt 3 SSG + Tailwind CSS + 本地 Markdown（构建期 `markdown-it` + `Shiki`）** 构建的极简轻量个人博客，专为低内存服务器（1.6 GiB RAM）打造，宿主机仅需原生 Nginx 直出静态文件（常驻内存 **≤ 15 MiB**，零 MySQL、零 JVM、零后端运行时）。

> 完整全栈版（Spring Boot 4 + MySQL 8.0 + Nuxt 3 SSR + 后台管理/笔记/随笔/评论）完整保留在仓库的 **[`fullstack`](https://github.com/lka-top/mystic-garden/tree/fullstack)** 分支。

## 特性概览

- **纯静态单页阅读体验**：保留个人名片、实时时钟、糖果色标签云、分类筛选、多列等高文章卡片网格与文章阅读页（`/articles/<slug>`）；
- **构建期预编译**：`content/articles/*.md` 通过 Zod 严格校验 Frontmatter，在构建阶段由 `markdown-it` + `Shiki` 完成亮/暗双主题代码高亮、TOC 大纲抽取与静态 `/sitemap.xml` 生成；
- **零后端站内全文搜索**：构建期生成 `/data/search-index.json`，首次点击搜索框或按 `Ctrl+K` 时才按需懒加载，支持多词权重匹配与正文上下文高亮；
- **图片外置解耦**：历史及新增文章配图统一存放在宿主机 `/data/luokai-blog/uploads/`，Nginx `/uploads/` 只读直出，不膨胀 Git 仓库；
- **自动化轻量发布**：推送 `main` 后由 GitHub Actions 云端执行 `pnpm generate`，并通过 `rsync` 增量同步到服务器 `/var/www/mysgarden`。

## 本地开发与预览

```bash
# 安装依赖
pnpm install

# 本地开发（热重载）
pnpm dev

# 生成纯静态站点 (.output/public) 并本地 1:1 静态预览
pnpm generate
pnpm preview

# 质量校验
pnpm lint
pnpm typecheck
pnpm test
```

## 写作与发布

1. 在 `content/articles/` 下新建 `<slug>.md`，按约定填写 YAML Frontmatter（参考现有示例文章）；
2. 若需文章配图，可使用 [`scripts/upload-image.sh`](scripts/upload-image.sh) 同步到宿主机 `/data/luokai-blog/uploads/`；
3. 提交并推送到 `main`，等待 GitHub Actions 自动构建并同步上线。

## 服务器迁移与部署

详见 [`deploy/MIGRATION_GUIDE.md`](deploy/MIGRATION_GUIDE.md)，内含：
- 旧 MySQL 一次性低内存导出脚本：[`scripts/export-mysql-to-md.sh`](scripts/export-mysql-to-md.sh)
- 宿主机原生 Nginx 配置：[`deploy/nginx/mysgarden.top.conf`](deploy/nginx/mysgarden.top.conf)
- 零常驻 Certbot 自动续期单元：[`deploy/systemd/`](deploy/systemd/)
