import { useNotifications } from '../stores/notifications.store'
import { onUnmounted, ref } from 'vue'
import type { Match, VoteResult } from '../types/battle.types'
import { nextMatch, skipMatch, submitVote } from '../services/battle.service'
import { ensureAnonymous } from '../services/auth.service'
import { useBattleStore } from '../stores/battle.store'
import { errorMessage } from '../utils/formatters'
export function useBattle() {
  const match = ref<Match | null>(null),
    result = ref<VoteResult | null>(null),
    busy = ref(false),
    error = ref(''),
    ready = ref(false)
  const store = useBattleStore()
  const notifications = useNotifications()
  let generation = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  async function load(token?: string) {
    if (busy.value) return
    const request = ++generation
    busy.value = true
    error.value = ''
    try {
      await ensureAnonymous(token)
      const value = await nextMatch()
      if (request === generation) {
        result.value = null
        match.value = value
        ready.value = true
      }
    } catch (e) {
      if (request === generation) error.value = errorMessage(e)
    } finally {
      if (request === generation) busy.value = false
    }
  }
  async function vote(winner: string) {
    if (busy.value || result.value || !match.value) return
    busy.value = true
    error.value = ''
    const request = generation
    try {
      const committed = await submitVote(match.value.match_id, winner)
      if (request !== generation) return
      result.value = committed
      store.sessionVotes++
      notifications.show('Pilihanmu sudah masuk. Terima kasih sudah berbagi selera!')
      timer = setTimeout(() => {
        void load()
      }, 2400)
    } catch (e) {
      if (request === generation) error.value = errorMessage(e)
    } finally {
      if (request === generation) busy.value = false
    }
  }
  async function skip() {
    if (busy.value || result.value || !match.value) return
    busy.value = true
    error.value = ''
    const request = generation
    try {
      await skipMatch(match.value.match_id)
      if (request !== generation) return
      busy.value = false
      await load()
    } catch (e) {
      error.value = errorMessage(e)
      busy.value = false
    }
  }
  onUnmounted(() => {
    generation++
    clearTimeout(timer)
  })
  return { match, result, busy, error, ready, store, load, vote, skip }
}
