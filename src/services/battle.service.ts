import { client, demoMode } from '../lib/supabase'
import { demoCafes } from './demo'
import type { Match, VoteResult } from '../types/battle.types'
let demoIndex = 0
export async function nextMatch(): Promise<Match | null> {
  if (demoMode) {
    const i = demoIndex++ % demoCafes.length
    return {
      match_id: `preview-${i}`,
      expires_at: new Date(Date.now() + 600000).toISOString(),
      coffee_shop_a: demoCafes[i]!,
      coffee_shop_b: demoCafes[(i + 1) % demoCafes.length]!,
    }
  }
  const { data, error } = await client().rpc('get_next_match')
  if (error) throw error
  return data as unknown as Match | null
}
export async function submitVote(match: string, winner: string): Promise<VoteResult> {
  if (demoMode) throw new Error('This is a read-only preview. Connect Supabase to cast real votes.')
  const { data, error } = await client().rpc('submit_vote', {
    p_match_id: match,
    p_winner_id: winner,
  })
  if (error) throw error
  return data as unknown as VoteResult
}
export async function skipMatch(match: string) {
  if (demoMode) return
  const { error } = await client().rpc('skip_match', { p_match_id: match })
  if (error) throw error
}
