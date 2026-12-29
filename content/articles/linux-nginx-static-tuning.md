---
slug: linux-nginx-static-tuning
title: 低配云服务器 Nginx 静态站点与 Certbot 极简实践
summary: 在 1.6 GiB 小内存 Ubuntu 宿主机上，用不到 10 MiB 内存跑稳 HTTPS 静态站，同时无缝复用历史图片目录与自动续期证书。
category: 折腾记录
categorySlug: dev-notes
tags:
  - Nginx
  - Linux
  - HTTPS
coverImage: /images/banner-night.webp
isPinned: false
createdAt: 2026-12-25T15:20:00+08:00
---

## 为什么放弃常驻 Certbot 容器？

传统的 Docker Compose 方案经常用一个 `sleep 12h` 的容器循环执行 `certbot renew`。对高配机器无所谓，但在低内存宿主机上，Docker 守护进程叠加常驻续期容器完全是多余开销。

改用 Ubuntu 原生 `nginx` + `systemd timer` 后，平时系统里只有 Nginx 的 master 与单个 worker 进程，总 RSS 稳定在 **6～10 MiB**。

## 精简 Nginx 站点配置示例

```nginx
server {
    listen 443 ssl http2;
    server_name mysgarden.top www.mysgarden.top;

    root /var/www/mysgarden;
    index index.html;

    # 历史图片目录只读直出，强缓存 365 天
    location /uploads/ {
        alias /data/luokai-blog/uploads/;
        autoindex off;
        expires 365d;
        add_header Cache-Control "public, max-age=31536000, immutable";
        add_header Content-Security-Policy "default-src 'none'; sandbox" always;
    }

    # 静态构建产物长缓存
    location /_nuxt/ {
        expires 365d;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }

    location / {
        try_files $uri $uri/ /404.html;
    }
}
```

::: info 静态站缓存小技巧
带内容哈希的 `/_nuxt/` 资源可以放心给 1 年 `immutable` 缓存；而入口 `index.html` 与 `/data/search-index.json` 建议保持短缓存或 `no-cache`，确保每次 `rsync` 推送新文章后访客立刻看到更新。
:::

## 上线前的三项快速核对

1. 执行 `sudo nginx -t` 校验配置语法无报错；
2. 执行 `sudo certbot renew --dry-run` 确认非交互自动续期走通；
3. 使用 `free -h` 与 `ps -o rss,comm -C nginx` 确认实际内存占用符合红线预算。
