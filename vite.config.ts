import { defineConfig } from 'vite'
export default defineConfig({
  build: { outDir: 'node_modules/.pdflocal-dist', target: 'esnext' }
})
