// https://nuxt.com/docs/api/configuration/nuxt-config
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'

function loadPrerenderRoutes(): string[] {
  const routesFile = fileURLToPath(new URL('./app/generated/routes.json', import.meta.url))
  if (!fs.existsSync(routesFile)) return ['/']
  try {
    const parsed = JSON.parse(fs.readFileSync(routesFile, 'utf8')) as unknown
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === 'string' && item.startsWith('/'))
    }
  } catch {
    // 初次 prepare 前允许回退默认首页路由
  }
  return ['/']
}

export default defineNuxtConfig({
  compatibilityDate: '2024-04-03',
  future: {
    compatibilityVersion: 4
  },
  ssr: true,
  alias: {
    '~/types': fileURLToPath(new URL('./shared/types', import.meta.url)),
    '#shared': fileURLToPath(new URL('./shared', import.meta.url))
  },
  devtools: { enabled: false },

  modules: [
    '@nuxt/eslint',
    '@nuxtjs/tailwindcss',
    '@nuxtjs/color-mode',
    '@vueuse/nuxt',
    '@vueuse/motion/nuxt'
  ],

  experimental: {
    appManifest: false
  },

  nitro: {
    prerender: {
      crawlLinks: false,
      routes: [...loadPrerenderRoutes(), '/404.html']
    }
  },

  vite: {
    server: {
      allowedHosts: true
    }
  },

  colorMode: {
    classSuffix: '',
    preference: 'system',
    fallback: 'light'
  },

  css: ['~/assets/css/main.css'],

  runtimeConfig: {
    public: {
      siteName: '神秘花园',
      siteDescription: '记录游戏体验、兴趣爱好、知识笔记和生活随想，偶尔分享一些技术内容',
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'https://mysgarden.top',
      icpNumber: process.env.NUXT_PUBLIC_ICP_NUMBER || '蜀ICP备2026049694号',
      authorName: 'lka',
      authorBio: '喜欢游戏和各种有意思的事，也偶尔写点代码',
      authorAvatar: '/images/avatar.webp'
    }
  },

  app: {
    pageTransition: {
      name: 'page',
      mode: 'out-in'
    },
    head: {
      title: '神秘花园 - 游戏、兴趣与日常',
      titleTemplate: '%s | 神秘花园',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: '神秘花园 - 记录游戏体验、兴趣爱好、知识笔记和生活随想' },
        { name: 'keywords', content: 'lka, 个人博客, 游戏随笔, 兴趣分享, 技术记录' }
      ],
      link: [
        { rel: 'icon', type: 'image/png', href: '/favicon.png' },
        { rel: 'sitemap', type: 'application/xml', title: 'Sitemap', href: '/sitemap.xml' }
      ]
    }
  }
})
