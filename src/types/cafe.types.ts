export interface Cafe {
  id: string
  name: string
  slug: string
  description: string | null
  address: string | null
  district: string | null
  image_path: string | null
  google_maps_url: string | null
  instagram_url: string | null
  opening_hours: string | null
  elo_rating: number
  total_matches: number
  wins: number
  losses: number
  is_active: boolean
  created_at: string
  updated_at: string
  rank?: number | null
  trend?: number
}
export type CafeInput = Pick<
  Cafe,
  | 'name'
  | 'slug'
  | 'description'
  | 'address'
  | 'district'
  | 'image_path'
  | 'google_maps_url'
  | 'instagram_url'
  | 'opening_hours'
  | 'is_active'
>
export interface PageResult {
  items: Cafe[]
  total: number
}
export interface HistoryPoint {
  id: string
  rating_before: number
  rating_after: number
  created_at: string
}
export interface Analytics {
  total_cafes: number
  active_cafes: number
  total_votes: number
  completed_matches: number
  voting_accounts: number
  activity: { day: string; votes: number }[]
  recent: { id: string; winner: string; loser: string; created_at: string }[]
}
