import { defineStore } from 'pinia'
import { ref } from 'vue'
export const useNotifications = defineStore('notifications', () => {
  const message = ref('')
  let timer: ReturnType<typeof setTimeout> | undefined
  function show(text: string) {
    clearTimeout(timer)
    message.value = text
    timer = setTimeout(() => {
      message.value = ''
    }, 4500)
  }
  function dismiss() {
    clearTimeout(timer)
    message.value = ''
  }
  return { message, show, dismiss }
})
