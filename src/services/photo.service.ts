import photos from '../data/cafe-photos.json'

export interface CafePhoto {
  url: string
  source_url: string
  credit: string
  checked_on: string
  rights: string
}
const registry: Readonly<Record<string, CafePhoto>> = photos

// Resolve only curated identifiers, never arbitrary URLs supplied by a client.
export function cafePhoto(path: string | null): CafePhoto | undefined {
  if (!path?.startsWith('external/')) return undefined
  const slug = path.slice('external/'.length)
  return Object.hasOwn(registry, slug) ? registry[slug] : undefined
}
