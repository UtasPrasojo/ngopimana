import { defineConfig, devices } from '@playwright/test'
export default defineConfig({
  testDir: './tests/e2e-submissions',
  fullyParallel: true,
  use: { baseURL: 'http://127.0.0.1:5185', trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium' } },
  ],
  webServer: {
    command:
      'VITE_DEMO_MODE=false VITE_SUPABASE_URL=http://127.0.0.1:54321 VITE_SUPABASE_PUBLISHABLE_KEY=test-publishable-key VITE_TURNSTILE_SITE_KEY=test-site-key npm run dev -- --port 5185 --strictPort --bypass-lock',
    url: 'http://127.0.0.1:5185',
    reuseExistingServer: false,
  },
})
