import { useAuthStore } from '../stores/auth.store'
export const adminGuard = async () => {
  try {
    return (await useAuthStore().checkAdmin()) ? true : '/admin/login'
  } catch {
    return '/admin/login'
  }
}
