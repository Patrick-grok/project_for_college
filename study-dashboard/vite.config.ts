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
      strategies: 'injectManifest',
      srcDir: 'src/sw',
      filename: 'sw.ts',
      manifest: false,
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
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
