import { ref, computed, onMounted, onUnmounted } from 'vue'
import type { User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
export function useVerifiedAccount() {
  const user = ref<User | null>(null),
    loading = ref(true)
  const verified = computed(
    () => !!user.value && !user.value.is_anonymous && !!user.value.email_confirmed_at,
  )
  const subscription = supabase?.auth.onAuthStateChange((_event, session) => {
    user.value = session?.user ?? null
    loading.value = false
  })
  onMounted(async () => {
    try {
      if (supabase) {
        const result = await supabase.auth.getUser()
        user.value = result.data.user
      }
    } finally {
      loading.value = false
    }
  })
  onUnmounted(() => subscription?.data.subscription.unsubscribe())
  return { user, loading, verified }
}
