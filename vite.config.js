import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    // 后端骨架在 server/index.mjs（默认 8787）。开发时前端用相对路径 fetch('/api/…')，
    // 由 Vite 代理到本机 API；生产环境由 Nginx 做同样的反代，前端代码不用改。
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: false,
      },
    },
    watch: {
      ignored: [
        '**/.git/**',
        '**/node_modules/**',
        '**/shots/**',
        '**/.*.tmpdir/**',
        '**/.*.tmp',
      ],
    },
  },
})
