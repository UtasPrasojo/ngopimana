<script setup lang="ts">
import { ref } from 'vue'
import { Mail, LockKeyhole, Eye, EyeOff } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import { login } from '../../services/auth.service'
import { demoMode, captchaRequired } from '../../lib/supabase'
import { errorMessage } from '../../utils/formatters'
import Notice from '../../components/common/Notice.vue'
import CaptchaGate from '../../components/common/CaptchaGate.vue'
const email = ref(''),
  password = ref(''),
  error = ref(''),
  busy = ref(false),
  token = ref('')
const showPassword = ref(false)
const router = useRouter()
const captcha = ref<InstanceType<typeof CaptchaGate>>()
async function submit() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    await login(email.value, password.value, token.value)
    await router.push('/admin')
  } catch (e) {
    error.value = errorMessage(e)
    captcha.value?.reset()
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <section class="page login-page">
    <div class="eyebrow">BEHIND THE COUNTER</div>
    <h1>Welcome <em>back.</em></h1>
    <p class="hero-copy">Administrator access for the people keeping the coffee guide fresh.</p>
    <Notice
      v-if="demoMode"
      message="Admin sign-in requires a configured Supabase project. This preview is read-only."
    />
    <form @submit.prevent="submit">
      <label for="admin-email">Email</label>
      <div class="field-with-icon">
        <Mail :size="20" aria-hidden="true" /><input
          id="admin-email"
          v-model="email"
          type="email"
          autocomplete="username"
          placeholder="you@example.com"
          required
          maxlength="254"
        />
      </div>
      <label for="admin-password">Password</label>
      <div class="field-with-icon">
        <LockKeyhole :size="20" aria-hidden="true" /><input
          id="admin-password"
          v-model="password"
          :type="showPassword ? 'text' : 'password'"
          autocomplete="current-password"
          placeholder="Masukkan password"
          required
        /><button
          type="button"
          class="password-toggle"
          :aria-label="showPassword ? 'Sembunyikan password' : 'Tampilkan password'"
          :aria-pressed="showPassword"
          @click="showPassword = !showPassword"
        >
          <EyeOff v-if="showPassword" :size="20" /><Eye v-else :size="20" />
        </button>
      </div>
      <CaptchaGate ref="captcha" @verified="token = $event" /><Notice
        :message="error"
        error
      /><button class="button" :disabled="busy || demoMode || (captchaRequired && !token)">
        {{ busy ? 'Signing in…' : 'Sign in' }}
      </button>
    </form>
  </section>
</template>
