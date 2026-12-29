# 洛凯花园轻量版 · 成都服务器迁移与上线指南

本指南面向阿里云成都轻量应用服务器（Ubuntu 24.04，2C / 1.6 GiB RAM），全程 **零干扰共存服务**（严禁触碰 `hermes-gateway.service`、`/srv/videolingo-pub/` 与 `/etc/cron.d/videolingo-pub`），宿主机博客常驻内存严格控制在 **`≤ 15 MiB`**（实测 Nginx 约 6～10 MiB）。

> 原完整全栈代码已完整保留在 GitHub 仓库的 **`fullstack`** 分支，服务器上的 `/app/mystic-garden` 目录与 `luokai_mysql_data` 卷保持原封不动。

---

## 第一步：在宿主机启用原生 Nginx 与零常驻 Certbot 续期

> 确认旧的 5 个博客容器仍处于停止且 `restart=no` 状态（避免占用 80/443 端口）。

```bash
# 1. 安装宿主机原生 Nginx 与 Certbot（不额外启动数据库或应用运行时）
sudo apt-get update
sudo apt-get install -y nginx certbot rsync

# 2. 准备静态站目录（GitHub Actions rsync 目标目录）
sudo mkdir -p /var/www/mysgarden /app/mystic-garden/certbot/www

# 3. 调整 Nginx worker 数为 1（1.6 GiB 机器上最省内存，约 6–10 MiB）
sudo sed -i 's/^worker_processes.*/worker_processes 1;/' /etc/nginx/nginx.conf

# 4. 安装站点配置（将仓库中 deploy/nginx/mysgarden.top.conf 复制到宿主机）
sudo rm -f /etc/nginx/sites-enabled/default
sudo cp /path/to/deploy/nginx/mysgarden.top.conf /etc/nginx/sites-available/mysgarden.top.conf
sudo ln -sf /etc/nginx/sites-available/mysgarden.top.conf /etc/nginx/sites-enabled/mysgarden.top.conf

# 5. 校验并启动 Nginx
sudo nginx -t
sudo systemctl enable --now nginx
sudo systemctl reload nginx
```

### 启用零常驻 Certbot 自动续期（替代旧 `luokai-certbot` 死循环容器）

```bash
# 1. 安装 systemd service 与 timer
sudo cp /path/to/deploy/systemd/mysgarden-certbot.service /etc/systemd/system/
sudo cp /path/to/deploy/systemd/mysgarden-certbot.timer /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now mysgarden-certbot.timer

# 2. 演练自动续期（不会真正消耗配额）
sudo certbot renew --dry-run \
  --config-dir /app/mystic-garden/certbot/conf \
  --work-dir /var/lib/letsencrypt \
  --logs-dir /var/log/letsencrypt \
  --webroot -w /app/mystic-garden/certbot/www
```

---

## 第二步：一次性低内存导出旧 MySQL 文章

在成都服务器上执行本仓库自带的 `scripts/export-mysql-to-md.sh`（使用临时容器 `--innodb-buffer-pool-size=64M`，导出完自动销毁，不修改原 `luokai-mysql` 容器）：

```bash
# 在服务器上执行导出
bash export-mysql-to-md.sh /tmp/mystic-garden-export

# 查看导出的 Markdown 数量与离线冷备
ls -la /tmp/mystic-garden-export/articles
ls -lh /tmp/mystic-garden-export/legacy-backup.json
```

随后把 `/tmp/mystic-garden-export/articles/*.md` 拉回本地仓库的 `content/articles/`（可删除 5 篇演示示例文章），在本地运行 `pnpm generate && pnpm preview` 预览无误后，`git push origin main` 即可在 30 秒内自动同步全量文章上线！

> **注意**：`legacy-backup.json` 中包含历史草稿、私密笔记、随笔与评论，请妥善保存到你的本地私有备份盘，**不要提交到公开 Git 仓库**。

---

## 第三步：上线验收清单

```bash
# 1. 核对 Nginx 常驻内存（目标 <= 15 MiB）
ps -o pid,rss,vsz,comm -C nginx
free -h

# 2. 核对共存服务未被任何干扰
systemctl status hermes-gateway.service --no-pager
ls -la /etc/cron.d/videolingo-pub

# 3. 核对线上 HTTPS、历史图片与旧路由 301 重定向
curl -I https://mysgarden.top/
curl -I https://mysgarden.top/archive
curl -sI https://mysgarden.top/data/search-index.json | head -n 5
```

---

## 日常写作与配图工作流

1. **上传新配图**（不进 Git 仓库，直接同步至 `/data/luokai-blog/uploads/YYYY/MM/`）：
   ```bash
   BLOG_SSH_TARGET="root@你的服务器IP" bash scripts/upload-image.sh ./my-photo.webp
   # 自动输出可直接粘贴进文章的 Markdown：![my-photo](/uploads/2026/12/my-photo.webp)
   ```
2. **编写文章**：在 `content/articles/<slug>.md` 新增或编辑 Markdown 文件；
3. **本地预览**：`pnpm dev`（开发热重载）或 `pnpm generate && pnpm preview`（1:1 生产静态预览）；
4. **一键发布**：`git push origin main`，GitHub Actions 云端编译后通过 `rsync` 增量推送到 `/var/www/mysgarden`。
