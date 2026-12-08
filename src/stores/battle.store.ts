import { defineStore } from 'pinia'
import { ref } from 'vue'
export const useBattleStore = defineStore('battle', () => {
  const sessionVotes = ref(0)
  return { sessionVotes }
})
