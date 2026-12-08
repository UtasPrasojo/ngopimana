<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
const emit = defineEmits<{ verified: [token: string] }>()
const container = ref<HTMLDivElement>()
const error = ref('')
let widget: string | undefined
interface Turnstile {
  render: (
    element: HTMLElement,
    options: {
      sitekey: string
      callback: (token: string) => void
      'expired-callback': () => void
      'error-callback': () => void
    },
  ) => string
  remove: (id: string) => void
  reset: (id: string) => void
}
const api = () => (window as unknown as { turnstile?: Turnstile }).turnstile
const key = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined
let interval: ReturnType<typeof setInterval> | undefined
function reset() {
  emit('verified', '')
  error.value = ''
  if (widget) api()?.reset(widget)
}
defineExpose({ reset })
onMounted(() => {
  if (!key) {
    emit('verified', '')
    return
  }
  if (!document.querySelector('#turnstile-script')) {
    const script = document.createElement('script')
    script.id = 'turnstile-script'
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    script.async = true
    script.onerror = () => {
      error.value = 'Verification could not load. Check your connection and reload this page.'
    }
    document.head.append(script)
  }
  let attempts = 0
  interval = setInterval(() => {
    const turnstile = api()
    if (++attempts > 100) {
      clearInterval(interval)
      error.value = 'Verification could not load. Please reload this page.'
    }
    if (turnstile && container.value) {
      clearInterval(interval)
      widget = turnstile.render(container.value, {
        sitekey: key,
        callback: (token) => {
          error.value = ''
          emit('verified', token)
        },
        'expired-callback': reset,
        'error-callback': () => {
          emit('verified', '')
          error.value = 'Verification failed. Please try again.'
        },
      })
    }
  }, 150)
})
onUnmounted(() => {
  clearInterval(interval)
  if (widget) api()?.remove(widget)
})
</script>
<template>
  <div ref="container" class="captcha"></div>
  <p v-if="error" class="notice notice-error" role="alert">
    {{ error }} <button class="text-button" @click="reset">Retry verification</button>
  </p>
</template>
