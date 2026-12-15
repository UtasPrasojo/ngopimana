import { test, expect, type Page } from '@playwright/test'
import { Image } from 'imagescript'
import { emptySubmission } from '../../supabase/functions/_shared/submission-validation'
const input = {
  ...emptySubmission(),
  name: 'Kedai Test',
  branch: '',
  description: 'Kedai dengan area duduk terbuka dan meja kerja yang nyaman untuk pengunjung.',
  address: 'Jalan Contoh Nomor 12',
  village: 'Caturtunggal',
  district: 'Depok',
  regency: 'Sleman',
  latitude: -7.77,
  longitude: 110.38,
  maps_url: 'https://www.google.com/maps/place/?cid=123',
  relationship: 'visitor',
  operating_status: 'open',
  accuracy_consent: true,
  photo_consent: true,
  review_consent: true,
}
async function transport(
  page: Page,
  options: {
    admin?: boolean
    anonymous?: boolean
    correction?: boolean
    captchaReady?: boolean
  } = {},
) {
  const user = {
    id: '10000000-0000-4000-8000-000000000002',
    aud: 'authenticated',
    role: 'authenticated',
    email: 'test@example.invalid',
    email_confirmed_at: new Date().toISOString(),
    is_anonymous: false,
    app_metadata: { provider: 'email' },
    user_metadata: {},
    created_at: new Date().toISOString(),
  }
  const expires_at = Math.floor(Date.now() / 1000) + 3600
  const access_token = `${Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')}.${Buffer.from(JSON.stringify({ sub: user.id, role: 'authenticated', exp: expires_at })).toString('base64url')}.test`
  if (!options.anonymous)
    await page.addInitScript(
      (session) => {
        localStorage.setItem('sb-127-auth-token', JSON.stringify(session))
      },
      {
        access_token,
        refresh_token: 'test',
        token_type: 'bearer',
        expires_in: 3600,
        expires_at,
        user,
      },
    )
  let submitted = 0,
    reviewed = 0,
    status = options.correction ? 'changes_requested' : 'pending'
  let present = !!options.admin || !!options.correction
  const proposal = () => ({
    id: '30000000-0000-4000-8000-000000000001',
    data: input,
    status,
    front_path: 'private/front.jpg',
    interior_path: 'private/interior.jpg',
    feedback: options.correction ? 'Perbaiki foto bagian depan' : '',
    cafe_id: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  })
  await page.route('https://challenges.cloudflare.com/**', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: `window.turnstile={render:(el,o)=>{window.testCaptcha=o;setTimeout(()=>o.callback('test-token'),10);return 'widget'},reset:()=>setTimeout(()=>window.testCaptcha.callback('test-token'),10),remove:()=>{}};`,
    }),
  )
  await page.route('https://tile.openstreetmap.org/**', (route) => route.abort())
  await page.route('http://127.0.0.1:54321/**', async (route) => {
    const req = route.request(),
      url = new URL(req.url())
    let response: unknown = {}
    if (url.pathname.includes('/auth/v1/user')) response = user
    else if (url.pathname.includes('/auth/v1/token'))
      response = {
        access_token,
        refresh_token: 'test',
        token_type: 'bearer',
        expires_in: 3600,
        expires_at,
        user,
      }
    else if (url.pathname.includes('/auth/v1/signup'))
      response = { user: { ...user, email_confirmed_at: null }, session: null }
    else if (url.pathname.endsWith('is_admin')) response = !!options.admin
    else if (url.pathname.endsWith('admin_analytics'))
      response = {
        total_cafes: 0,
        active_cafes: 0,
        total_votes: 0,
        completed_matches: 0,
        voting_accounts: 0,
        activity: [],
        recent: [],
      }
    else if (url.pathname.endsWith('list_submissions'))
      response = { items: present ? [proposal()] : [], total: present ? 1 : 0 }
    else if (url.pathname.endsWith('submission_duplicates')) response = []
    else if (req.method() === 'POST' && url.pathname.includes('/storage/v1/object/sign/'))
      response = { signedURL: '/object/sign/cafe-submissions/photo?token=test' }
    else if (url.pathname.includes('/object/sign/cafe-submissions/photo')) {
      await route.fulfill({
        contentType: 'image/png',
        body: Buffer.from(await new Image(400, 300).fill(0xae304eff).encodePNG()),
      })
      return
    } else if (url.pathname.endsWith('/functions/v1/cafe-submissions')) {
      if (req.method() === 'GET') response = { captchaConfigured: options.captchaReady !== false }
      else if (req.headers()['content-type']?.includes('application/json')) {
        reviewed++
        status = 'approved'
        response = { cafe_id: 'new-cafe' }
      } else {
        submitted++
        present = true
        status = 'pending'
        response = { id: proposal().id }
      }
    }
    await route.fulfill({ json: response })
  })
  return { submitted: () => submitted, reviewed: () => reviewed }
}
test('anonymous visitors must verify email before proposing', async ({ page }) => {
  await transport(page, { anonymous: true })
  await page.goto('/suggest')
  await expect(page).toHaveURL(/login\?next=suggest/)
  await expect(page.getByRole('button', { name: 'Masuk dengan email' })).toBeVisible()
})
test('verified user submits required fields, photos and consents and sees pending status', async ({
  page,
}) => {
  const api = await transport(page)
  await page.goto('/suggest')
  await page.getByLabel('Nama kedai *', { exact: true }).fill(input.name)
  await page.getByLabel('Tautan tempat Google Maps').fill(input.maps_url)
  await page.getByLabel('Alamat lengkap').fill(input.address)
  await page.getByLabel('Kabupaten/kota').selectOption('Sleman')
  await page.getByRole('combobox', { name: /^Kecamatan/ }).selectOption('Depok')
  await page.getByLabel('Kelurahan/desa').fill(input.village)
  await page.getByLabel('Latitude', { exact: true }).fill('-7.77')
  await page.getByLabel('Longitude', { exact: true }).fill('110.38')
  await page.getByLabel('Deskripsi kedai').fill(input.description)
  await page.getByLabel('Status operasional').selectOption('open')
  await page.getByLabel('Hubungan Anda').selectOption('visitor')
  await page.getByLabel('Foto tampak depan *', { exact: true }).setInputFiles({
    name: 'front.png',
    mimeType: 'image/png',
    buffer: Buffer.from(await new Image(400, 300).fill(0xae304eff).encodePNG()),
  })
  await page.getByLabel('Foto area kedai *', { exact: true }).setInputFiles({
    name: 'interior.png',
    mimeType: 'image/png',
    buffer: Buffer.from(await new Image(400, 300).fill(0x112233ff).encodePNG()),
  })
  await page.getByLabel('Nama, cabang, alamat').check()
  await page.getByLabel('Saya memiliki hak').check()
  await page.getByLabel('Saya memahami usulan').check()
  await page.screenshot({
    path: `artifacts/submission-form-${test.info().project.name}.png`,
    fullPage: true,
    scale: 'css',
  })
  await page.getByRole('button', { name: 'Kirim usulan kedai', exact: true }).click()
  await expect(page.getByText('Usulan terkirim.', { exact: false })).toBeVisible()
  await expect(page.getByText('Menunggu ditinjau', { exact: true })).toBeVisible()
  expect(api.submitted()).toBe(1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
test('returned proposals reopen with feedback and missing CAPTCHA fails closed', async ({
  page,
}) => {
  await transport(page, { correction: true, captchaReady: false })
  await page.goto('/suggest')
  await expect(page.getByText('Perlu perbaikan', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Perbaiki usulan', exact: true }).click()
  await expect(page.getByLabel('Nama kedai *', { exact: true })).toHaveValue(input.name)
  await expect(page.getByRole('button', { name: 'Kirim usulan kedai', exact: true })).toBeDisabled()
})
test('admin checks evidence before approving and ordinary members cannot enter review', async ({
  page,
}, testInfo) => {
  const api = await transport(page, { admin: true })
  await page.goto('/admin/submissions')
  await expect(page.getByRole('heading', { name: 'Daftar usulan' })).toBeVisible()
  await page.screenshot({
    path: `artifacts/admin-submissions-queue-${testInfo.project.name}.png`,
    fullPage: true,
  })
  await page.getByRole('button', { name: 'Tinjau usulan' }).click()
  await expect(page.getByRole('button', { name: 'Setujui & publikasikan' })).toBeDisabled()
  await page.getByLabel('Saya memeriksa kedai sudah buka').check()
  await page.getByLabel('Kedua foto cocok').check()
  await page.getByLabel('Saya memeriksa kandidat duplikat').check()
  await expect(page.locator('.proposal-photos img')).toHaveCount(2)
  await expect
    .poll(() =>
      page
        .locator('.proposal-photos img')
        .evaluateAll((images) =>
          images.every(
            (image) =>
              image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0,
          ),
        ),
    )
    .toBe(true)
  const viewport = page.viewportSize()!
  for (const width of [320, 768]) {
    await page.setViewportSize({ width, height: 900 })
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true)
  }
  await page.setViewportSize(viewport)
  await page.screenshot({
    path: `artifacts/admin-submissions-review-${testInfo.project.name}.png`,
    fullPage: true,
  })
  await page.getByRole('button', { name: 'Setujui & publikasikan' }).click()
  await expect(page.getByText('Kedai dipublikasikan dan mulai dari 1.400 Points.')).toBeVisible()
  expect(api.reviewed()).toBe(1)
})
test('non-admin verified member is redirected from moderation', async ({ page }) => {
  await transport(page)
  await page.goto('/admin/submissions')
  await expect(page).toHaveURL(/login/)
})

test('email password login sends a member back to the proposal form', async ({ page }) => {
  await transport(page, { anonymous: true })
  await page.goto('/login?next=suggest')
  await page.getByLabel('Email', { exact: true }).fill('test@example.invalid')
  await page.getByLabel('Password', { exact: true }).fill('ExamplePassword12!')
  await page.getByRole('button', { name: 'Masuk dengan email' }).click()
  await expect(page).toHaveURL(/\/suggest$/)
  await expect(page.getByLabel('Nama kedai *', { exact: true })).toBeVisible()
})
test('shared login sends administrators to the protected dashboard', async ({ page }) => {
  await transport(page, { anonymous: true, admin: true })
  await page.goto('/login')
  await page.getByLabel('Email', { exact: true }).fill('test@example.invalid')
  await page.getByLabel('Password', { exact: true }).fill('ExamplePassword12!')
  await page.getByRole('button', { name: 'Masuk dengan email' }).click()
  await expect(page).toHaveURL(/\/admin$/)
})
test('registration checks matching passwords then requests email confirmation', async ({
  page,
}) => {
  await transport(page, { anonymous: true })
  await page.goto('/login')
  await page.getByRole('button', { name: 'Daftar', exact: true }).click()
  await page.getByLabel('Email', { exact: true }).fill('test@example.invalid')
  await page.getByLabel('Password (min. 12 karakter)', { exact: true }).fill('ExamplePassword12!')
  await page.getByLabel('Konfirmasi password').fill('DifferentPassword12!')
  await page.getByRole('button', { name: 'Buat akun' }).click()
  await expect(page.getByText('Konfirmasi password belum sama.')).toBeVisible()
  await page.getByLabel('Konfirmasi password').fill('ExamplePassword12!')
  await page.getByRole('button', { name: 'Buat akun' }).click()
  await expect(
    page.getByText('Periksa email Anda untuk konfirmasi pendaftaran,', { exact: false }),
  ).toBeVisible()
})
