import { defineStore } from 'pinia'
import { ref } from 'vue'
import { isAdmin } from '../services/auth.service'
import { supabase } from '../lib/supabase'
export const useAuthStore = defineStore('auth', () => {
  const admin = ref(false)
  supabase?.auth.onAuthStateChange(() => {
    admin.value = false
  })
  async function checkAdmin() {
    admin.value = await isAdmin()
    return admin.value
  }
  return { admin, checkAdmin }
})
