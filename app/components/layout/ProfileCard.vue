<script setup lang="ts">
import {
  Github,
  Mail,
  Sparkles,
  BookOpen,
  FolderTree,
  Tag as TagIcon
} from 'lucide-vue-next'
import { useContentIndex } from '~/composables/useContent'

const config = useRuntimeConfig()
const authorName = String(config.public.authorName || 'lka')
const authorBio = String(config.public.authorBio || '喜欢游戏和各种有意思的事，也偶尔写点代码')
const authorAvatar = String(config.public.authorAvatar || '/images/avatar.webp')

const contentIndex = useContentIndex()
const stats = {
  articles: contentIndex.totalArticles,
  categories: contentIndex.categories.length,
  tags: contentIndex.tags.length
}
</script>

<template>
  <div class="md3-card p-6 flex flex-col items-center text-center relative overflow-hidden group select-none">
    <!-- 顶部双色流光背景微粒 -->
    <div class="absolute -top-12 -right-12 w-36 h-36 bg-sky-400/20 rounded-full blur-2xl pointer-events-none group-hover:scale-125 transition-transform duration-500" />
    <div class="absolute -bottom-12 -left-12 w-36 h-36 bg-rose-400/15 rounded-full blur-2xl pointer-events-none" />

    <!-- 1. 头像区 -->
    <div class="relative mb-4">
      <div class="w-20 h-20 rounded-full overflow-hidden p-1 bg-gradient-to-tr from-sky-500 via-sky-300 to-rose-400 shadow-md shadow-sky-500/20 transition-transform duration-500 group-hover:scale-105 group-hover:rotate-2">
        <img
          :src="authorAvatar"
          :alt="authorName"
          class="w-full h-full object-cover rounded-full"
        >
      </div>
      <span
        class="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-rose-500 border-2 border-white dark:border-[#131c31] shadow-xs animate-pulse"
        title="正在逛花园"
      />
    </div>

    <!-- 2. 姓名与简介 -->
    <div class="space-y-1 mb-5">
      <div class="flex items-center justify-center gap-1.5 font-black text-lg text-slate-900 dark:text-white">
        <span>{{ authorName }}</span>
        <Sparkles class="w-4 h-4 text-sky-500" />
      </div>
      <p class="text-xs text-slate-500 dark:text-slate-400 font-light leading-relaxed max-w-xs">
        {{ authorBio }}
      </p>
    </div>

    <!-- 3. 静态统计卡片（文章 / 分类 / 标签） -->
    <div class="grid grid-cols-3 gap-2 w-full py-3 px-2 rounded-2xl bg-sky-50/60 dark:bg-slate-900/60 border border-sky-100/60 dark:border-slate-800/60 mb-5">
      <NuxtLink to="/" class="flex flex-col items-center group/stat hover:text-sky-600 dark:hover:text-sky-400 transition-colors">
        <span class="text-base font-extrabold font-mono text-sky-600 dark:text-sky-400 group-hover/stat:scale-110 transition-transform">
          {{ stats.articles }}
        </span>
        <span class="text-[10px] text-slate-400 font-medium flex items-center gap-0.5 mt-0.5">
          <BookOpen class="w-2.5 h-2.5 text-sky-500" /> 文章
        </span>
      </NuxtLink>

      <NuxtLink to="/" class="flex flex-col items-center group/stat hover:text-sky-600 dark:hover:text-sky-400 transition-colors border-x border-sky-200/50 dark:border-slate-800/60">
        <span class="text-base font-extrabold font-mono text-sky-600 dark:text-sky-400 group-hover/stat:scale-110 transition-transform">
          {{ stats.categories }}
        </span>
        <span class="text-[10px] text-slate-400 font-medium flex items-center gap-0.5 mt-0.5">
          <FolderTree class="w-2.5 h-2.5 text-rose-400" /> 分类
        </span>
      </NuxtLink>

      <NuxtLink to="/" class="flex flex-col items-center group/stat hover:text-sky-600 dark:hover:text-sky-400 transition-colors">
        <span class="text-base font-extrabold font-mono text-sky-600 dark:text-sky-400 group-hover/stat:scale-110 transition-transform">
          {{ stats.tags }}
        </span>
        <span class="text-[10px] text-slate-400 font-medium flex items-center gap-0.5 mt-0.5">
          <TagIcon class="w-2.5 h-2.5 text-amber-400" /> 标签
        </span>
      </NuxtLink>
    </div>

    <!-- 4. 社交图标栏 -->
    <div class="flex items-center justify-center gap-2.5">
      <a
        href="https://github.com/lka-top"
        target="_blank"
        rel="noopener noreferrer"
        class="p-2.5 rounded-full bg-sky-50 dark:bg-slate-800/80 text-slate-600 hover:text-white hover:bg-slate-900 dark:text-slate-400 dark:hover:text-slate-900 dark:hover:bg-white transition-all duration-200 hover:scale-110 shadow-xs"
        title="GitHub (@lka-top)"
      >
        <Github class="w-4 h-4" />
      </a>
      <a
        href="https://space.bilibili.com/190840886"
        target="_blank"
        rel="noopener noreferrer"
        class="p-2.5 rounded-full bg-pink-50 dark:bg-pink-950/40 text-[#FB7299] hover:text-white hover:bg-[#FB7299] transition-all duration-200 hover:scale-110 shadow-xs"
        title="哔哩哔哩 (Bilibili)"
      >
        <svg class="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M17.813 4.653h.854c1.51.054 2.769.578 3.773 1.574 1.004.995 1.524 2.249 1.56 3.76v7.36c-.036 1.51-.556 2.769-1.56 3.773s-2.262 1.524-3.773 1.56H5.333c-1.51-.036-2.769-.556-3.773-1.56S.036 18.858 0 17.347v-7.36c.036-1.511.556-2.765 1.56-3.76 1.004-.996 2.262-1.52 3.773-1.574h.774l-1.174-1.12a1.234 1.234 0 0 1-.373-.906c0-.356.124-.658.373-.907l.027-.027c.267-.249.573-.373.92-.373.347 0 .653.124.92.373L9.653 4.44c.071.071.134.142.187.213h4.267a.836.836 0 0 1 .16-.213l2.853-2.747c.267-.249.573-.373.92-.373.347 0 .662.151.929.4.267.249.391.551.391.907 0 .355-.124.657-.373.906zM5.333 7.24c-.746.018-1.373.276-1.88.773-.506.498-.769 1.13-.786 1.894v7.52c.017.764.28 1.395.786 1.893.507.498 1.134.756 1.88.773h13.334c.746-.017 1.373-.275 1.88-.773.506-.498.769-1.129.786-1.893v-7.52c-.017-.765-.28-1.396-.786-1.894-.507-.497-1.134-.755-1.88-.773zM8 11.107c.373 0 .684.124.933.373.25.249.383.569.4.96v1.173c-.017.391-.15.711-.4.96-.249.25-.56.374-.933.374s-.684-.125-.933-.374c-.25-.249-.383-.569-.4-.96V12.44c0-.373.129-.689.386-.947.258-.257.574-.386.947-.386zm8 0c.373 0 .684.124.933.373.25.249.383.569.4.96v1.173c-.017.391-.15.711-.4.96-.249.25-.56.374-.933.374s-.684-.125-.933-.374c-.25-.249-.383-.569-.4-.96V12.44c.017-.391.15-.711.4-.96.249-.249.56-.373.933-.373Z" />
        </svg>
      </a>
      <a
        href="mailto:admin@mysgarden.top"
        class="p-2.5 rounded-full bg-rose-50 dark:bg-slate-800/80 text-rose-500 hover:text-white hover:bg-rose-500 dark:text-rose-400 dark:hover:text-white dark:hover:bg-rose-500 transition-all duration-200 hover:scale-110 shadow-xs"
        title="Email (admin@mysgarden.top)"
      >
        <Mail class="w-4 h-4" />
      </a>
    </div>
  </div>
</template>
