/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

function assertSupabaseEnvOnHosting(mode: string) {
  const onHosting = process.env.NETLIFY || process.env.VERCEL || process.env.CF_PAGES
  if (!onHosting) return
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const missing = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY'].filter((k) => !env[k])
  if (missing.length) {
    throw new Error(
      `Не заданы переменные окружения: ${missing.join(', ')}. ` +
        'Добавь их в настройках хостинга (Netlify: Project configuration → Environment variables) и пересобери сайт.',
    )
  }
}

export default defineConfig(({ mode }) => {
  assertSupabaseEnvOnHosting(mode)
  return {
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'favicon.ico', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'Учёба — дашборд успеваемости',
        short_name: 'Учёба',
        description: 'Личный дашборд успеваемости: баллы, КТ, дедлайны, заметки',
        lang: 'ru',
        theme_color: '#fafafa',
        background_color: '#fafafa',
        display: 'standalone',
        start_url: '/',
        orientation: 'portrait',
        categories: ['education', 'productivity'],
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Предметы', url: '/subjects', icons: [{ src: 'pwa-192x192.png', sizes: '192x192' }] },
          { name: 'Сроки', url: '/deadlines', icons: [{ src: 'pwa-192x192.png', sizes: '192x192' }] },
          { name: 'Заметки', url: '/notes', icons: [{ src: 'pwa-192x192.png', sizes: '192x192' }] },
        ],
      },
      workbox: {
        navigateFallback: '/index.html',
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    chunkSizeWarningLimit: 1000,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
  }
})
