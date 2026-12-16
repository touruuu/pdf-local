import { defineConfig } from 'vite'
export default defineConfig(({ mode }) => ({
  base: mode === 'pages' ? '/pdf-local/' : '/',
  build: { outDir: 'node_modules/.pdflocal-dist', target: 'esnext' }
}))
