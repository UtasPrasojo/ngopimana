import type { Cafe } from './cafe.types'
export type BattleCafe = Pick<
  Cafe,
  'id' | 'name' | 'slug' | 'district' | 'address' | 'google_maps_url' | 'image_path' | 'description'
>
export interface Match {
  match_id: string
  expires_at: string
  coffee_shop_a: BattleCafe
  coffee_shop_b: BattleCafe
}
export interface VoteResult {
  vote_id: string
  match_id: string
  winner_id: string
  loser_id: string
  ratings: { coffee_shop_id: string; rating_before: number; rating_after: number }[]
}
