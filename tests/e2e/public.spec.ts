import { test, expect } from '@playwright/test'
test('catalog preview supports honest personal choices and Maps links', async ({
  page,
}, testInfo) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Jodoh ngopimu, yang mana?' })).toBeVisible()
  await expect(page.getByText('Pilihanmu belum masuk peringkat komunitas.')).toBeVisible()
  await expect(page.locator('.montsky-main')).toBeVisible()
  await expect(page.locator('.montsky-main')).toHaveAttribute('src', '/montsky/wave.png')
  const cards = page.locator('.battle-card')
  await expect(cards).toHaveCount(2)
  await expect
    .poll(async () => {
      const first = await cards.nth(0).boundingBox()
      const second = await cards.nth(1).boundingBox()
      return !!(first && second && Math.abs(first.y - second.y) < 2)
    })
    .toBe(true)
  await expect(page.getByRole('link', { name: 'Google Maps' }).first()).toHaveAttribute(
    'href',
    /maps.google.com/,
  )
  await expect(page.locator('.battle-photo img').first()).toHaveAttribute(
    'src',
    /cloudfront.net|cafe-placeholder/,
  )
  await page.locator('.battle-photo img').evaluateAll(async (images) => {
    await Promise.race([
      Promise.all(images.map((i) => (i as HTMLImageElement).decode().catch(() => {}))),
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ])
  })
  await page.screenshot({
    path: `artifacts/ngopi-mana-${testInfo.project.name}.png`,
    fullPage: true,
  })
  await page.getByRole('button', { name: 'Coba pilih Hayati Specialty Coffee' }).click()
  await expect(
    page.getByText(
      'Pilihan percobaan tersimpan untuk sesi ini. Peringkat komunitas tidak berubah.',
    ),
  ).toBeVisible()
  await expect(page.getByText('1 pilihan coba sesi ini')).toBeVisible()
  await expect(page.locator('.winner')).toHaveCount(1)
  await expect(page.locator('.montsky-main')).toHaveAttribute('src', '/montsky/cheer.png')
  await expect(page.getByRole('heading', { name: 'Blanco Coffee and Books' })).toBeVisible({
    timeout: 6000,
  })
  await page.getByRole('button', { name: 'Kenalan dengan yang lain' }).click()
  await expect(page.getByRole('heading', { name: 'Simetri Coffee Roaster' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  )
})
test('preview choices do not create community rankings', async ({ page }) => {
  await page.goto('/leaderboard')
  await expect(page.getByText('Cerita favoritnya baru dimulai.')).toBeVisible()
  await page.getByRole('button', { name: 'Kenalan dengan kedai baru' }).click()
  await page.getByRole('searchbox').fill('Hayati')
  await expect(page.locator('tbody tr')).toHaveCount(1)
  await expect(page.getByRole('link', { name: 'Hayati Specialty Coffee' })).toBeVisible()
})
test('real venue discovery filters and exposes sourced addresses', async ({ page }) => {
  await page.goto('/explore')
  await expect(page.locator('.cafe-card')).toHaveCount(12)
  await expect(page.getByText('1 / 5')).toBeVisible()
  await page.getByRole('button', { name: 'Berikutnya' }).click()
  await expect(page.getByRole('heading', { name: 'Tadasih', exact: true })).toBeVisible()
  await page.getByRole('searchbox').fill('Blanco')
  await page.getByRole('combobox').selectOption('Jetis')
  await expect(page.locator('.cafe-card')).toHaveCount(1)
  await page.locator('.cafe-card').click()
  await expect(page.getByRole('heading', { name: 'Blanco Coffee and Books' })).toBeVisible()
  await expect(
    page.getByText('Jl. Kranggan No. 30, Cokrodiningratan, Jetis, Kota Yogyakarta'),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: 'Sumber lokasi: Situs kedai' })).toHaveAttribute(
    'href',
    'https://blancocoffee.id/contact/',
  )
  await expect(page.getByText('Riwayat rating muncul setelah dua pertandingan.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Google Maps' })).toHaveAttribute(
    'href',
    /google.com\/maps\/search/,
  )
})
test('admin routes remain protected in preview', async ({ page }) => {
  await page.goto('/admin/cafes')
  await expect(page).toHaveURL(/login/)
  await expect(page.getByRole('button', { name: 'Masuk dengan email' })).toBeDisabled()
})
test('venue photos retain attribution and recover from a broken external source', async ({
  page,
}) => {
  await page.route('https://cdn.sejutacita.id/**', (route) => route.abort())
  await page.goto('/cafes/blanco-coffee-and-books')
  await expect(page.locator('.detail-cover')).toHaveAttribute('src', '/cafe-placeholder.svg')
  await expect(page.locator('.detail-cover')).toHaveAttribute('alt', /foto belum tersedia/)
  await expect(
    page.getByRole('link', { name: 'Tribun News · via Dealls', exact: true }),
  ).toHaveAttribute('href', 'https://dealls.com/pengembangan-karir/coffee-shop-yogyakarta')
  await expect(page.getByRole('heading', { name: 'Blanco Coffee and Books' })).toBeVisible()
})
test('branding, keyboard access and privacy explain cafe matching', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Jodoh ngopimu, yang mana?' })).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Langsung ke konten' })).toBeFocused()
  await expect(page.locator('body')).not.toContainText(/brewmash/i)
  await page.goto('/about')
  await expect(page.getByRole('heading', { name: 'Privasi tetap punya tempat.' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Kenapa ada mode coba?' })).toBeVisible()
})

test('narrow screens retain navigation, filters and readable ranking cards', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/')
  const navigation = page.getByRole('navigation', { name: 'Navigasi utama' })
  await expect(navigation).toBeVisible()
  await expect(page.locator('.battle-card')).toHaveCount(2)
  for (const button of await page.locator('.vote-button').all()) {
    const box = await button.boundingBox()
    expect(box?.height).toBeGreaterThanOrEqual(44)
  }
  await navigation.getByRole('link', { name: 'Jelajah kedai' }).click()
  await page.getByRole('searchbox').fill('Blanco')
  await expect(page.locator('.cafe-card')).toHaveCount(1)
  await page.getByRole('button', { name: 'Reset filter' }).click()
  await expect(page.locator('.cafe-card')).toHaveCount(12)
  await navigation.getByRole('link', { name: 'Paling disukai' }).click()
  await page.getByRole('button', { name: 'Kenalan dengan kedai baru' }).click()
  await expect(page.locator('tbody tr')).toHaveCount(12)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  )
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.screenshot({
    path: 'artifacts/ngopi-mana-narrow-ranking.png',
    fullPage: false,
    scale: 'css',
  })
})

test('reduced motion keeps content and voting usable without animations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('.battle-card')).toHaveCount(2)
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
  await page.getByRole('button', { name: 'Coba pilih Hayati Specialty Coffee' }).click()
  await expect(page.locator('.winner')).toHaveCount(1)
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
})

test('floating navigation and password visibility remain accessible', async ({ page }) => {
  await page.goto('/admin/login')
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.locator('.site-header')).toHaveCount(0)
  await expect(page.locator('.site-footer')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Kembali', exact: true })).toBeVisible()
  const password = page.getByLabel('Password', { exact: true })
  await password.fill('visibility-check')
  await expect(password).toHaveAttribute('type', 'password')
  await page.getByRole('button', { name: 'Tampilkan password' }).click()
  await expect(password).toHaveAttribute('type', 'text')
  await page.getByRole('button', { name: 'Sembunyikan password' }).click()
  await expect(password).toHaveAttribute('type', 'password')
  await page.screenshot({
    path: `artifacts/floating-login-${test.info().project.name}.png`,
    fullPage: true,
    scale: 'css',
  })
})

test('scroll entrances settle into readable sections and respect changing motion preferences', async ({
  page,
}) => {
  await page.goto('/')
  const section = page.locator('.montsky-discovery .scroll-entrance').first()
  await section.scrollIntoViewIfNeeded()
  await expect.poll(() => section.evaluate((el) => Number(getComputedStyle(el).opacity))).toBe(1)
  await expect(section.getByRole('link')).toBeVisible()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(() => section.evaluate((el) => getComputedStyle(el).transform)).toBe('none')
  const footer = page.locator('.footer-invitation')
  await footer.scrollIntoViewIfNeeded()
  await expect(footer.getByRole('link', { name: 'Usulkan kedai' })).toBeVisible()
  await footer.getByRole('link', { name: 'Usulkan kedai' }).focus()
  await expect(footer).toBeVisible()
  await expect(footer.getByRole('link', { name: 'Usulkan kedai' })).toBeVisible()
  await page
    .getByRole('navigation', { name: 'Navigasi utama' })
    .getByRole('link', { name: 'Jelajah kedai' })
    .click()
  await expect(page.locator('.cafe-card')).toHaveCount(12)
})

test('authentication back button returns to the previous app page or home', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('button', { name: 'Kembali', exact: true }).click()
  await expect(page).toHaveURL(/\/$/)
  await page
    .getByRole('navigation', { name: 'Navigasi utama' })
    .getByRole('link', { name: 'Jelajah kedai' })
    .click()
  await expect(page.locator('.cafe-card')).toHaveCount(12)
  await page.getByRole('link', { name: 'Akun saya', exact: true }).last().click()
  await expect(page).toHaveURL(/\/login$/)
  await page.getByRole('button', { name: 'Kembali', exact: true }).click()
  await expect(page).toHaveURL(/\/explore$/)
})

test('login and registration fit compact viewports without page scrolling', async ({ page }) => {
  for (const size of [
    { width: 1280, height: 720 },
    { width: 390, height: 844 },
    { width: 360, height: 640 },
    { width: 320, height: 568 },
  ]) {
    await page.setViewportSize(size)
    await page.goto('/login')
    for (const mode of ['Masuk', 'Daftar']) {
      await page.getByRole('button', { name: mode, exact: true }).click()
      await expect
        .poll(() =>
          page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1),
        )
        .toBe(true)
      const submit = page.getByRole('button', {
        name: mode === 'Masuk' ? 'Masuk dengan email' : 'Buat akun',
        exact: true,
      })
      await expect(submit).toBeInViewport()
    }
  }
})
