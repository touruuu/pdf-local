import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4173'

export default defineConfig({
  testDir: './tests',
  outputDir: './node_modules/.playwright-results',
  testMatch: '**/*.spec.ts',
  use: { baseURL },
  webServer: { command: 'npm run start', url: baseURL, reuseExistingServer: false },
  projects: [360, 1280].map(width => ({
    name: 'chromium-' + width,
    use: { browserName: 'chromium', viewport: { width, height: 800 } }
  }))
})
