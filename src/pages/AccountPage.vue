<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { Mail, LockKeyhole, Eye, EyeOff } from 'lucide-vue-next'
import { client, demoMode, captchaRequired } from '../lib/supabase'
import { signInAccount, registerAccount, isAdmin } from '../services/auth.service'
import { useVerifiedAccount } from '../composables/useVerifiedAccount'
import { errorMessage } from '../utils/formatters'
import Notice from '../components/common/Notice.vue'
import CaptchaGate from '../components/common/CaptchaGate.vue'
const { user, verified, loading } = useVerifiedAccount()
const router = useRouter(),
  route = useRoute()
const mode = ref<'login' | 'register'>('login'),
  email = ref(''),
  password = ref(''),
  confirmation = ref('')
const token = ref(''),
  busy = ref(false),
  message = ref(''),
  error = ref(''),
  showPassword = ref(false),
  showConfirmation = ref(false),
  admin = ref(false)
const captcha = ref<InstanceType<typeof CaptchaGate>>()
let roleVersion = 0
watch(
  verified,
  async (value) => {
    const version = ++roleVersion
    admin.value = false
    if (value) {
      try {
        const result = await isAdmin()
        if (version === roleVersion) admin.value = result
      } catch {
        /* Server guards still enforce authorization. */
      }
    }
  },
  { immediate: true },
)
function switchMode(value: 'login' | 'register') {
  mode.value = value
  showPassword.value = false
  showConfirmation.value = false
  password.value = ''
  confirmation.value = ''
  error.value = ''
  message.value = ''
  captcha.value?.reset()
}
async function submit() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  message.value = ''
  try {
    if (mode.value === 'register') {
      if (password.value !== confirmation.value) throw new Error('Konfirmasi password belum sama.')
      await registerAccount(email.value.trim(), password.value, token.value)
      message.value =
        'Periksa email Anda untuk konfirmasi pendaftaran, lalu masuk dengan email dan password. Jika email sudah terdaftar, gunakan akun yang sudah ada.'
      password.value = ''
      confirmation.value = ''
    } else {
      const role = await signInAccount(email.value.trim(), password.value, token.value)
      password.value = ''
      await router.replace(
        role.admin ? '/admin' : route.query.next === 'suggest' ? '/suggest' : '/suggest',
      )
    }
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    busy.value = false
    captcha.value?.reset()
  }
}
async function signout() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const { error: failure } = await client().auth.signOut()
    if (failure) throw failure
    admin.value = false
    password.value = ''
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    busy.value = false
  }
}
async function setPassword() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  message.value = ''
  try {
    if (password.value.length < 12) throw new Error('Gunakan password minimal 12 karakter.')
    const { error: failure } = await client().auth.updateUser({ password: password.value })
    if (failure) throw failure
    password.value = ''
    message.value = 'Password berhasil disimpan.'
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <section
    class="page submission-page login-page account-page"
    :class="{ 'is-register': mode === 'register' }"
  >
    <div class="eyebrow">TEMAN NGOPI, SATU TEMPAT</div>
    <h1>
      {{ verified ? 'Halo,' : mode === 'login' ? 'Ketemu' : 'Kenalan' }}
      <em>{{ verified ? 'teman ngopi.' : mode === 'login' ? 'lagi.' : 'dulu, yuk.' }}</em>
    </h1>
    <p class="hero-copy">
      {{
        verified
          ? 'Kelola akun dan kenalkan kedai favoritmu.'
          : mode === 'register'
            ? 'Daftar untuk ikut mengenalkan kedai favoritmu.'
            : 'Masuk untuk melanjutkan ke kedai favoritmu.'
      }}
    </p>
    <Notice v-if="demoMode" message="Mode coba: akun tidak dikirim." />
    <Notice :message="error" error />
    <p v-if="message" class="notice" role="status">{{ message }}</p>
    <p v-if="loading">Memeriksa akun…</p>
    <template v-else-if="verified">
      <p>
        Masuk sebagai <strong>{{ user?.email }}</strong>
      </p>
      <RouterLink v-if="admin" to="/admin" class="button">Buka dashboard</RouterLink>
      <RouterLink v-else to="/suggest" class="button">Usulkan kedai</RouterLink>
      <form @submit.prevent="setPassword">
        <label for="new-account-password">Password baru</label
        ><input
          id="new-account-password"
          v-model="password"
          type="password"
          minlength="12"
          maxlength="128"
          autocomplete="new-password"
          required
        /><button class="button secondary" :disabled="busy">Simpan password</button>
      </form>
      <button class="text-button" :disabled="busy" @click="signout">Keluar akun</button>
    </template>
    <template v-else>
      <div class="account-tabs" aria-label="Akses akun">
        <button
          type="button"
          :aria-pressed="mode === 'login'"
          :disabled="busy"
          @click="switchMode('login')"
        >
          Masuk</button
        ><button
          type="button"
          :aria-pressed="mode === 'register'"
          :disabled="busy"
          @click="switchMode('register')"
        >
          Daftar
        </button>
      </div>
      <form @submit.prevent="submit">
        <label for="account-email">Email</label>
        <div class="field-with-icon">
          <Mail :size="20" aria-hidden="true" /><input
            id="account-email"
            v-model="email"
            type="email"
            autocomplete="username"
            placeholder="kamu@example.com"
            required
            maxlength="254"
          />
        </div>
        <label for="account-password"
          >Password <small v-if="mode === 'register'">(min. 12 karakter)</small></label
        >
        <div class="field-with-icon">
          <LockKeyhole :size="20" aria-hidden="true" /><input
            id="account-password"
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            :autocomplete="mode === 'login' ? 'current-password' : 'new-password'"
            :minlength="mode === 'register' ? 12 : 1"
            maxlength="128"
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
        <template v-if="mode === 'register'">
          <label for="account-confirmation">Konfirmasi password</label>
          <div class="field-with-icon">
            <LockKeyhole :size="20" aria-hidden="true" />
            <input
              id="account-confirmation"
              v-model="confirmation"
              :type="showConfirmation ? 'text' : 'password'"
              autocomplete="new-password"
              minlength="12"
              maxlength="128"
              required
            />
            <button
              type="button"
              class="password-toggle"
              :aria-label="
                showConfirmation
                  ? 'Sembunyikan konfirmasi password'
                  : 'Tampilkan konfirmasi password'
              "
              :aria-pressed="showConfirmation"
              @click="showConfirmation = !showConfirmation"
            >
              <EyeOff v-if="showConfirmation" :size="20" /><Eye v-else :size="20" />
            </button>
          </div>
          <p class="muted small">Verifikasi email sebelum mengusulkan kedai.</p></template
        >
        <CaptchaGate ref="captcha" @verified="token = $event" />
        <button class="button" :disabled="busy || demoMode || (captchaRequired && !token)">
          {{ busy ? 'Memproses…' : mode === 'login' ? 'Masuk dengan email' : 'Buat akun' }}
        </button>
      </form>
    </template>
  </section>
</template>
