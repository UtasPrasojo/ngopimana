import { client, demoMode } from '../lib/supabase'
let pending: Promise<void> | null = null
export async function ensureAnonymous(captchaToken?: string) {
  if (demoMode) return
  if (pending) return pending
  pending = (async () => {
    const { data, error } = await client().auth.getSession()
    if (error) throw error
    if (data.session) return
    const result = await client().auth.signInAnonymously({ options: { captchaToken } })
    if (result.error) throw result.error
  })()
  try {
    await pending
  } finally {
    pending = null
  }
}
export async function isAdmin() {
  if (demoMode) return false
  const { data, error } = await client().rpc('is_admin')
  if (error) throw error
  return data === true
}
export async function login(email: string, password: string, captchaToken?: string) {
  const { error } = await client().auth.signInWithPassword({
    email,
    password,
    options: { captchaToken },
  })
  if (error) throw error
  if (!(await isAdmin())) {
    await client().auth.signOut()
    throw new Error('This account does not have administrator access.')
  }
}
export async function logout() {
  const { error } = await client().auth.signOut()
  if (error) throw error
}

export async function signInAccount(email: string, password: string, captchaToken?: string) {
  const { data, error } = await client().auth.signInWithPassword({
    email,
    password,
    options: { captchaToken },
  })
  if (error) throw error
  if (!data.user || data.user.is_anonymous || !data.user.email_confirmed_at) {
    await client().auth.signOut()
    throw new Error('Verifikasi email Anda terlebih dahulu sebelum masuk.')
  }
  return { admin: await isAdmin() }
}
export async function registerAccount(email: string, password: string, captchaToken?: string) {
  if (password.length < 12 || password.length > 128)
    throw new Error('Gunakan password 12–128 karakter.')
  const { data, error } = await client().auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${window.location.origin}/account`, captchaToken },
  })
  if (error) throw error
  return !!data.session
}
