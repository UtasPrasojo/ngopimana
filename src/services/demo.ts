import type { Cafe } from '../types/cafe.types'
import catalog from '../data/jogja-cafes.json' with { type: 'json' }
// The venue facts are real; this read-only catalog has no community vote history.
export const demoCafes: Cafe[] = catalog.map((cafe) => ({
  ...cafe,
  elo_rating: 1400,
  total_matches: 0,
  wins: 0,
  losses: 0,
  is_active: true,
  created_at: '2026-12-03T00:00:00Z',
  updated_at: '2026-12-03T00:00:00Z',
  rank: null,
  trend: 0,
}))
export function catalogSource(slug: string, address: string | null) {
  return catalog.find((cafe) => cafe.slug === slug && cafe.address === address)
}
