<script setup lang="ts">
import { ArrowLeft } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import AuthVisual from '../components/auth/AuthVisual.vue'
const router = useRouter()
function goBack() {
  const previous = router.options.history.state.back
  if (
    typeof previous === 'string' &&
    previous.startsWith('/') &&
    !previous.startsWith('//') &&
    !/^\/(login|account|admin\/login)(?:[/?#]|$)/.test(previous)
  )
    router.back()
  else void router.replace('/')
}
</script>
<template>
  <main class="auth-screen">
    <button type="button" class="auth-back" @click="goBack">
      <ArrowLeft :size="18" /> Kembali
    </button>
    <div class="auth-shell">
      <div class="auth-form-pane">
        <RouterLink to="/" class="logo auth-logo" aria-label="Ngopi Mana beranda"
          >ngopi <span class="brand-word">mana.</span></RouterLink
        >
        <RouterView />
        <p class="auth-privacy">
          Baca
          <RouterLink to="/about">informasi privasi Ngopi Mana</RouterLink>.
        </p>
      </div>
      <AuthVisual />
    </div>
  </main>
</template>
