import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import fs from 'node:fs'
import path from 'node:path'
import frappeui from 'frappe-ui/vite'

const frappeUIRoot = fs.realpathSync(
  path.resolve(import.meta.dirname, 'node_modules/frappe-ui'),
)

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    frappeui({
      frontendRoute: '/scribble',
      frappeProxy: true,
      lucideIcons: true,
      jinjaBootData: true,
      // its esbuild helper breaks Vite 8's dependency scan
      codeLanguages: false,
      buildConfig: {
        outDir: '../scribble/public/frontend',
        indexHtmlPath: '../scribble/www/scribble.html',
        emptyOutDir: true,
        sourcemap: true,
      },
    }),
    vue(),
    vueJsx(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
    },
    dedupe: [
      'vue',
      'vue-router',
      'pinia',
      'frappe-ui',
      'reka-ui',
      '@vueuse/core',
      'dompurify',
    ],
  },
  optimizeDeps: {
    include: ['tailwind.config.js'],
    // frappe-ui ships TypeScript/Vue source; excluding avoids double-bundling its SFCs
    exclude: ['frappe-ui'],
  },
  server: {
    allowedHosts: true,
    fs: {
      // Allow serving frappe-ui assets (such as Inter woff2 fonts) in dev
      allow: [path.resolve(import.meta.dirname, '..'), frappeUIRoot],
    },
  },
})
