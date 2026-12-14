import { supabase } from '../lib/supabase'
import { useAuthStore } from '../stores/auth.store'
export const adminGuard = async () => {
  try {
    return (await useAuthStore().checkAdmin()) ? true : '/admin/login'
  } catch {
    return '/admin/login'
  }
}

export const submissionGuard = async () => {
  try {
    if (!supabase) return { path: '/account', query: { next: 'suggest' } }
    const { data, error } = await supabase.auth.getUser()
    if (!error && data.user && !data.user.is_anonymous && data.user.email_confirmed_at) return true
  } catch {
    /* Keep the destination when authentication is unavailable. */
  }
  return { path: '/account', query: { next: 'suggest' } }
}
