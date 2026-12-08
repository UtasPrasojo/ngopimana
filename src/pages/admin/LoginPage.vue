<script setup lang="ts">
import { ref } from 'vue'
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
      <label
        >Email<input
          v-model="email"
          type="email"
          autocomplete="username"
          required
          maxlength="254" /></label
      ><label
        >Password<input
          v-model="password"
          type="password"
          autocomplete="current-password"
          required /></label
      ><CaptchaGate ref="captcha" @verified="token = $event" /><Notice
        :message="error"
        error
      /><button class="button" :disabled="busy || demoMode || (captchaRequired && !token)">
        {{ busy ? 'Signing in…' : 'Sign in' }}
      </button>
    </form>
  </section>
</template>
