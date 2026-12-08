import { client, demoMode } from '../lib/supabase'
import { listCafes } from './cafe.service'
import type { PageResult } from '../types/cafe.types'
export async function leaderboard(
  page = 1,
  search = '',
  district = '',
  ranked = true,
): Promise<PageResult> {
  if (demoMode) return ranked ? { items: [], total: 0 } : listCafes(page, search, district)
  const { data, error } = await client().rpc('get_leaderboard', {
    p_page: page,
    p_search: search,
    p_district: district,
    p_ranked: ranked,
  })
  if (error) throw error
  return data as unknown as PageResult
}
