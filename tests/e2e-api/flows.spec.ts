// UI integration tests with a deterministic mocked Supabase transport.
// Real SQL permissions, atomicity and concurrency are exercised separately in tests/integration.
import { test, expect, type Page } from '@playwright/test'
import { demoCafes } from '../../src/services/demo'
async function transport(page: Page, options: { failVote?: boolean; failNext?: boolean } = {}) {
  let current = 0,
    admin = false,
    submissions = 0,
    signups = 0,
    saved = false
  const cafes = demoCafes.slice(0, 3).map((c) => ({ ...c, image_path: null }))
  const session = () => {
    const user = {
      id: '10000000-0000-4000-8000-000000000001',
      aud: 'authenticated',
      role: 'authenticated',
      email: admin ? 'admin@example.com' : '',
      email_confirmed_at: admin ? new Date().toISOString() : null,
      is_anonymous: !admin,
      app_metadata: { provider: admin ? 'email' : 'anonymous' },
      user_metadata: {},
      created_at: new Date().toISOString(),
    }
    const exp = Math.floor(Date.now() / 1000) + 3600
    return {
      access_token: `${Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')}.${Buffer.from(JSON.stringify({ sub: user.id, role: 'authenticated', exp, is_anonymous: !admin })).toString('base64url')}.testsignature`,
      token_type: 'bearer',
      expires_in: 3600,
      expires_at: exp,
      refresh_token: 'test-refresh-token',
      user,
    }
  }
  await page.route('http://127.0.0.1:54321/**', async (route) => {
    const url = new URL(route.request().url())
    const body = route.request().postDataJSON() as Record<string, unknown> | null
    let response: unknown = null
    if (url.pathname.includes('/auth/v1/signup')) {
      signups++
      response = session()
    } else if (url.pathname.includes('/auth/v1/token')) {
      admin = true
      response = session()
    } else if (url.pathname.includes('/auth/v1/user')) response = session().user
    else if (url.pathname.includes('/auth/v1/logout')) {
      admin = false
      response = {}
    } else {
      const rpc = url.pathname.split('/').pop()
      if (rpc === 'get_next_match' && current > 0 && options.failNext) {
        await route.fulfill({
          status: 503,
          json: { message: 'Next match temporarily unavailable' },
        })
        return
      }
      if (rpc === 'get_next_match')
        response = {
          match_id: `match-${current}`,
          expires_at: new Date(Date.now() + 600000).toISOString(),
          coffee_shop_a: cafes[current % 2],
          coffee_shop_b: cafes[(current % 2) + 1],
        }
      if (rpc === 'submit_vote') {
        submissions++
        if (options.failVote) {
          await route.fulfill({
            status: 400,
            json: { message: 'Match expired or unavailable', code: 'P0001' },
          })
          return
        }
        response = {
          vote_id: 'vote-1',
          match_id: body?.p_match_id,
          winner_id: body?.p_winner_id,
          loser_id: cafes[1]!.id,
          ratings: cafes.slice(0, 2).map((c) => ({
            coffee_shop_id: c.id,
            rating_before: 1400,
            rating_after: c.id === body?.p_winner_id ? 1416 : 1384,
          })),
        }
        current++
      }
      if (rpc === 'skip_match') {
        current++
        response = null
      }
      if (rpc === 'is_admin') response = admin
      if (rpc === 'admin_analytics')
        response = {
          total_cafes: 3,
          active_cafes: 3,
          total_votes: 3,
          completed_matches: 3,
          voting_accounts: 1,
          activity: [
            { day: new Date().toISOString().slice(0, 10) + 'T00:00:00', votes: 1 },
            {
              day: new Date(Date.now() - 10 * 86400000).toISOString().slice(0, 10) + 'T00:00:00',
              votes: 2,
            },
          ],
          recent: [
            {
              id: 'vote-recent',
              winner: 'Hayati Specialty Coffee',
              loser: 'Blanco Coffee and Books',
              created_at: new Date().toISOString(),
            },
          ],
        }
      if (rpc === 'admin_cafes') response = { items: cafes, total: cafes.length }
      if (rpc === 'admin_save_cafe') {
        saved = true
        response = cafes[0]!.id
      }
    }
    await route.fulfill({ status: 200, json: response })
  })
  return {
    get submissions() {
      return submissions
    },
    get signups() {
      return signups
    },
    get saved() {
      return saved
    },
  }
}
test('anonymous session, confirmed vote, next match and skip', async ({ page }) => {
  const state = await transport(page)
  await page.goto('/')
  const button = page.getByRole('button', { name: 'Pilih Hayati Specialty Coffee' })
  await expect(button).toBeEnabled()
  expect(state.signups).toBe(1)
  await button.click()
  await expect(
    page.getByText('Pilihanmu sudah masuk. Pasangan kedai berikutnya sedang disiapkan…'),
  ).toBeVisible()
  await expect(button).toBeDisabled()
  await expect(button).toContainText('1,416')
  await expect(page.getByText('1 pilihan sesi ini')).toBeVisible()
  expect(state.submissions).toBe(1)
  await expect(page.getByRole('heading', { name: 'Blanco Coffee and Books' })).toBeVisible({
    timeout: 6000,
  })
  await page.getByRole('button', { name: 'Kenalan dengan yang lain' }).click()
  await expect(page.getByRole('heading', { name: 'Hayati Specialty Coffee' })).toBeVisible()
})
test('failed vote never changes rating or session count', async ({ page }) => {
  const state = await transport(page, { failVote: true })
  await page.goto('/')
  await page.getByRole('button', { name: 'Pilih Hayati Specialty Coffee' }).click()
  await expect(page.getByRole('alert')).toContainText('Match expired')
  await expect(page.getByText('0 pilihan sesi ini')).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Pilih Hayati Specialty Coffee' }),
  ).not.toContainText('1,416')
  expect(state.submissions).toBe(1)
})
test('administrator login, analytics, editing and validation', async ({ page }, testInfo) => {
  const state = await transport(page)
  await page.goto('/admin/login')
  await page.getByLabel('Email').fill('admin@example.com')
  await page.getByLabel('Password', { exact: true }).fill('test-password')
  await page.getByRole('button', { name: 'Masuk dengan email' }).click()
  await expect(page).toHaveURL(/\/admin$/)
  await expect(page.getByText('Total kedai')).toBeVisible()
  await expect(page.locator('.apexcharts-canvas')).toBeVisible()
  await expect(page.getByRole('img', { name: 'Grafik 30 hari: 3 vote selesai' })).toBeVisible()
  await expect(page.getByRole('cell', { name: 'Hayati Specialty Coffee' })).toBeVisible()
  await page.getByLabel('Periode aktivitas').selectOption('7')
  await expect(page.getByRole('img', { name: 'Grafik 7 hari: 1 vote selesai' })).toBeVisible()
  await page.getByRole('button', { name: 'Perbarui' }).click()
  await expect(page.getByRole('button', { name: 'Perbarui' })).toBeEnabled()
  await page.getByLabel('Periode aktivitas').selectOption('30')
  await expect(page.getByRole('img', { name: 'Grafik 30 hari: 3 vote selesai' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  )
  const originalViewport = page.viewportSize()!
  for (const width of [320, 768]) {
    await page.setViewportSize({ width, height: 900 })
    await expect(page.getByRole('heading', { name: 'Aktivitas voting' })).toBeVisible()
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true)
  }
  await page.setViewportSize(originalViewport)
  await page.screenshot({ path: testInfo.outputPath('admin-dashboard.png'), fullPage: true })
  await page.getByRole('link', { name: 'Manage coffee shops' }).click()
  await expect(page.getByRole('heading', { name: 'Daftar kedai' })).toBeVisible()
  await page.screenshot({
    path: `artifacts/admin-cafes-${testInfo.project.name}.png`,
    fullPage: true,
  })
  await page.getByRole('button', { name: 'Tambah kedai', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Tambah kedai baru' })).toBeVisible()
  await page.getByRole('button', { name: 'Batal', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Tambah kedai baru' })).toHaveCount(0)
  await page
    .getByRole('button', { name: /^Edit / })
    .first()
    .click()
  await page.getByLabel('Nama kedai', { exact: true }).fill('Verified café')
  await page.getByLabel('Aktif dan tampil di publik').uncheck()
  for (const width of [320, 768]) {
    await page.setViewportSize({ width, height: 900 })
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true)
  }
  await page.setViewportSize(originalViewport)
  await page.screenshot({
    path: `artifacts/admin-cafe-editor-${testInfo.project.name}.png`,
    fullPage: true,
  })
  await page.getByRole('button', { name: 'Simpan kedai' }).click()
  await expect(page.getByText('Kedai berhasil disimpan.')).toBeVisible()
  expect(state.saved).toBe(true)
})

test('failed next-match request preserves committed result', async ({ page }) => {
  const state = await transport(page, { failNext: true })
  await page.goto('/')
  const button = page.getByRole('button', { name: 'Pilih Hayati Specialty Coffee' })
  await button.click()
  await expect(page.getByRole('alert')).toContainText('Next match temporarily unavailable', {
    timeout: 6000,
  })
  await expect(button).toBeDisabled()
  await expect(button).toContainText('1,416')
  expect(state.submissions).toBe(1)
})
