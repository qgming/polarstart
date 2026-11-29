import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

const AIHOT_ORIGIN = 'https://aihot.news'
const AIHOT_API_PREFIX = '/api/v1'
const AIHOT_USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'

const createAihotProxy = () => ({
  target: AIHOT_ORIGIN,
  changeOrigin: true,
  rewrite: (path: string) => path.replace(/^\/aihot-api/, AIHOT_API_PREFIX),
  configure: (proxy: { on: (event: 'proxyReq', handler: (proxyReq: { setHeader: (name: string, value: string) => void }) => void) => void }) => {
    proxy.on('proxyReq', (proxyReq) => {
      proxyReq.setHeader('Accept-Encoding', 'gzip, br')
      proxyReq.setHeader('User-Agent', AIHOT_USER_AGENT)
    })
  }
})

export default defineConfig({
  plugins: [vue()],
  server: {
    proxy: {
      '/aihot-api': createAihotProxy()
    }
  },
  preview: {
    proxy: {
      '/aihot-api': createAihotProxy()
    }
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  }
})
