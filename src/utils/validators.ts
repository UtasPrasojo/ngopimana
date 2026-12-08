import type { CafeInput } from '../types/cafe.types'
export function safeUrl(value: string | null) {
  if (!value) return ''
  try {
    const u = new URL(value)
    return u.protocol === 'https:' ? u.href : ''
  } catch {
    return ''
  }
}
export function validateCafe(c: CafeInput): string[] {
  const errors: string[] = []
  if (!c.name.trim() || c.name.length > 150) errors.push('Name must contain 1–150 characters.')
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.slug) || c.slug.length > 180)
    errors.push('Use a lowercase, hyphenated slug.')
  for (const [value, max, label] of [
    [c.description, 4000, 'Description'],
    [c.address, 500, 'Address'],
    [c.district, 100, 'District'],
    [c.opening_hours, 500, 'Opening hours'],
  ] as const)
    if ((value?.length ?? 0) > max) errors.push(`${label} is too long.`)
  for (const url of [c.google_maps_url, c.instagram_url])
    if (url && (!safeUrl(url) || url.length > 2048))
      errors.push('Links must be valid HTTPS URLs under 2,048 characters.')
  return errors
}
export function validateImage(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    throw new Error('Choose a JPEG, PNG, or WebP image.')
  if (file.size > 2 * 1024 * 1024) throw new Error('Images must be 2 MB or smaller.')
}
