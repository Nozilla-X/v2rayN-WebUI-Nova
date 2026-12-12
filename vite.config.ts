import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { version } from './package.json'

const revision = process.env.NOVA_BUILD_SHA
const buildVersion = revision ? `${version}-dev.${revision.slice(0, 8)}` : version

export default defineConfig({
  base: './',
  define: { __NOVA_VERSION__: JSON.stringify(buildVersion) },
  publicDir: 'Public',
  plugins: [vue()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: process.env.VITE_API_TARGET || 'http://127.0.0.1:5080',
        changeOrigin: true,
      },
    },
  },
  build: {
    target: 'es2022',
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        manualChunks: {
          vue: ['vue', 'vue-i18n'],
        },
      },
    },
  },
})
