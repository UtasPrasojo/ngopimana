<script setup lang="ts">
import { ref } from 'vue'
import { client, demoMode, captchaRequired } from '../lib/supabase'
import { useVerifiedAccount } from '../composables/useVerifiedAccount'
import { errorMessage } from '../utils/formatters'
import Notice from '../components/common/Notice.vue'
import CaptchaGate from '../components/common/CaptchaGate.vue'
const { user, verified, loading } = useVerifiedAccount()
const email = ref(''),
  token = ref(''),
  password = ref(''),
  busy = ref(false),
  message = ref(''),
  error = ref('')
const captcha = ref<InstanceType<typeof CaptchaGate>>()
async function run(action: () => Promise<void>) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  message.value = ''
  try {
    await action()
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    busy.value = false
    captcha.value?.reset()
  }
}
function sendLink() {
  void run(async () => {
    const { error } = await client().auth.signInWithOtp({
      email: email.value,
      options: {
        emailRedirectTo: `${window.location.origin}/account`,
        captchaToken: token.value,
        shouldCreateUser: true,
      },
    })
    if (error) throw error
    message.value =
      'Periksa email Anda dan buka tautan masuk. Tautan juga memverifikasi email; cek folder Spam jika belum terlihat.'
  })
}
function setPassword() {
  void run(async () => {
    if (password.value.length < 12) throw new Error('Gunakan password minimal 12 karakter.')
    const { error } = await client().auth.updateUser({ password: password.value })
    if (error) throw error
    password.value = ''
    message.value =
      'Password berhasil disimpan. Jika akun Anda admin, gunakan email dan password ini di /admin/login.'
  })
}
function signout() {
  void run(async () => {
    const { error } = await client().auth.signOut()
    if (error) throw error
  })
}
</script>
<template>
  <section class="page submission-page">
    <div class="eyebrow">KONTRIBUSI DARI TEMAN NGOPI</div>
    <h1>Kenalan lewat <em>email.</em></h1>
    <p>
      Masuk dengan tautan email untuk mengusulkan kedai dan mengikuti statusnya. Voting tetap bisa
      dilakukan tanpa registrasi.
    </p>
    <Notice
      v-if="demoMode"
      message="Akun dan pengajuan memerlukan koneksi Supabase. Mode coba tidak mengirim email."
    />
    <Notice :message="error" error />
    <p v-if="message" class="notice" role="status">{{ message }}</p>
    <p v-if="loading">Memeriksa akun…</p>
    <template v-else-if="verified">
      <p>
        Email terverifikasi: <strong>{{ user?.email }}</strong>
      </p>
      <RouterLink to="/suggest" class="button">Usulkan kedai</RouterLink>
      <form class="submission-panel" @submit.prevent="setPassword">
        <h2>Atur password</h2>
        <p>
          Untuk akses dengan password, termasuk login admin jika Anda diberi peran administrator.
        </p>
        <label
          >Password baru<input
            v-model="password"
            type="password"
            autocomplete="new-password"
            minlength="12"
            maxlength="128"
            required
        /></label>
        <button class="button" :disabled="busy">Simpan password</button>
      </form>
      <RouterLink to="/admin/login">Buka login admin</RouterLink> ·
      <button class="text-button" :disabled="busy" @click="signout">Keluar akun</button>
    </template>
    <form v-else class="submission-panel" @submit.prevent="sendLink">
      <label
        >Email Anda<input
          v-model="email"
          type="email"
          autocomplete="email"
          required
          maxlength="254"
      /></label>
      <CaptchaGate ref="captcha" @verified="token = $event" />
      <button class="button" :disabled="busy || demoMode || (captchaRequired && !token)">
        {{ busy ? 'Mengirim…' : 'Kirim tautan masuk' }}
      </button>
      <p class="muted">
        Tautan berlaku sekali pakai. Menggunakan email terverifikasi tidak otomatis memberi akses
        admin.
      </p>
    </form>
  </section>
</template>
