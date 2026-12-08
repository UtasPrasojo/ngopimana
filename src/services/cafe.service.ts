import { client, demoMode } from '../lib/supabase'
import type { Cafe, HistoryPoint, PageResult } from '../types/cafe.types'
import { demoCafes } from './demo'
import { cafePhoto } from './photo.service'
export async function listCafes(page = 1, search = '', district = ''): Promise<PageResult> {
  if (demoMode) {
    const items = demoCafes.filter(
      (c) =>
        c.name.toLowerCase().includes(search.toLowerCase()) &&
        (!district || c.district === district),
    )
    return { items: items.slice((page - 1) * 12, page * 12), total: items.length }
  }
  const { data, error } = await client().rpc('get_cafes', {
    p_page: page,
    p_search: search,
    p_district: district,
  })
  if (error) throw error
  return data as unknown as PageResult
}
export async function getDistricts(): Promise<string[]> {
  if (demoMode) return [...new Set(demoCafes.map((c) => c.district!))].sort()
  const { data, error } = await client().rpc('get_districts')
  if (error) throw error
  return data as string[]
}
export async function cafeDetail(slug: string): Promise<Cafe | null> {
  if (demoMode) return demoCafes.find((c) => c.slug === slug) ?? null
  const { data, error } = await client().rpc('get_cafe_detail', { p_slug: slug })
  if (error) throw error
  return data as unknown as Cafe | null
}
export async function ratingHistory(id: string, page = 1): Promise<HistoryPoint[]> {
  if (demoMode) return []
  const { data, error } = await client().rpc('get_rating_history', { p_cafe_id: id, p_page: page })
  if (error) throw error
  return data as unknown as HistoryPoint[]
}
export function imageUrl(path: string | null) {
  if (!path) return '/cafe-placeholder.svg'
  if (/^community\/[0-9a-f-]{36}$/.test(path))
    return `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/community-photo?id=${path.slice(10)}`
  if (path.startsWith('external/')) return cafePhoto(path)?.url ?? '/cafe-placeholder.svg'
  if (path.startsWith('demo/') || path.startsWith('illustrations/')) return '/cafe-placeholder.svg'
  return client().storage.from('cafe-images').getPublicUrl(path).data.publicUrl
}
