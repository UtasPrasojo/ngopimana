import { createClient } from '@supabase/supabase-js'
import type { Database } from '../types/database.types'
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined
export const demoMode = import.meta.env.VITE_DEMO_MODE === 'true'
export const captchaRequired = Boolean(import.meta.env.VITE_TURNSTILE_SITE_KEY)
function validUrl(value: string | undefined) {
  try {
    const parsed = new URL(value ?? '')
    return (
      parsed.protocol === 'https:' ||
      (parsed.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(parsed.hostname))
    )
  } catch {
    return false
  }
}
function privilegedKey(value: string | undefined) {
  if (value?.startsWith('sb_secret_')) return true
  try {
    return JSON.parse(atob(value?.split('.')[1] ?? '')).role === 'service_role'
  } catch {
    return false
  }
}
export const configurationError =
  !demoMode && (!validUrl(url) || !key || privilegedKey(key))
    ? 'Connect Supabase to start brewing. Set a valid VITE_SUPABASE_URL and a public VITE_SUPABASE_PUBLISHABLE_KEY, then restart the app. For a read-only preview, set VITE_DEMO_MODE=true.'
    : ''
export const supabase =
  !demoMode && !configurationError && url && key ? createClient<Database>(url, key) : null
export function client() {
  if (!supabase) throw new Error('Supabase is not configured.')
  return supabase
}
