import regions from './regions.json' with { type: 'json' }
export { regions }
export interface SubmissionInput {
  name: string
  branch: string
  has_branches: boolean
  description: string
  address: string
  village: string
  district: string
  regency: string
  latitude: number | null
  longitude: number | null
  maps_url: string
  official_url: string
  operating_status: string
  relationship: string
  notes: string
  accuracy_consent: boolean
  photo_consent: boolean
  review_consent: boolean
}
export const emptySubmission = (): SubmissionInput => ({
  name: '',
  branch: '',
  has_branches: false,
  description: '',
  address: '',
  village: '',
  district: '',
  regency: '',
  latitude: null,
  longitude: null,
  maps_url: '',
  official_url: '',
  operating_status: '',
  relationship: '',
  notes: '',
  accuracy_consent: false,
  photo_consent: false,
  review_consent: false,
})
export function validateSubmission(input: SubmissionInput): string[] {
  const errors: string[] = []
  if (`${input.name} — ${input.branch}`.length > 150)
    errors.push('Gabungan nama dan cabang maksimal 150 karakter.')
  if (
    [input.address, input.village, input.district, input.regency, 'DI Yogyakarta'].join(', ')
      .length > 500
  )
    errors.push('Alamat termasuk wilayah maksimal 500 karakter.')
  for (const [field, min, max, label] of [
    ['name', 3, 100, 'Nama kedai'],
    ['description', 50, 500, 'Deskripsi'],
    ['address', 15, 500, 'Alamat'],
    ['village', 2, 100, 'Kelurahan'],
    ['branch', input.has_branches ? 2 : 0, 100, 'Cabang'],
    ['notes', 0, 1000, 'Catatan'],
  ] as const) {
    const value = input[field]
    if (typeof value !== 'string' || value.trim().length < min || value.length > max)
      errors.push(`${label}: ${min}–${max} karakter.`)
  }
  if (!(regions as Record<string, string[]>)[input.regency]?.includes(input.district))
    errors.push('Pilih kabupaten/kota dan kecamatan DIY yang sesuai.')
  if (
    !Number.isFinite(input.latitude) ||
    !Number.isFinite(input.longitude) ||
    input.latitude === null ||
    input.longitude === null ||
    input.latitude < -8.25 ||
    input.latitude > -7.45 ||
    input.longitude < 109.95 ||
    input.longitude > 110.85
  )
    errors.push('Pilih pin lokasi di sekitar DIY. Batas administratif diperiksa admin.')
  try {
    checkedMapsUrl(input.maps_url)
  } catch {
    errors.push('Gunakan tautan tempat Google Maps, bukan pencarian umum.')
  }
  if (input.official_url) {
    try {
      const url = new URL(input.official_url)
      if (
        url.protocol !== 'https:' ||
        url.username ||
        url.password ||
        input.official_url.length > 500
      )
        throw new Error()
    } catch {
      errors.push('Tautan resmi harus berupa URL HTTPS tanpa kredensial.')
    }
  }
  if (!['visitor', 'owner', 'staff'].includes(input.relationship))
    errors.push('Pilih hubungan Anda dengan kedai.')
  if (!['open', 'not_open', 'unsure'].includes(input.operating_status))
    errors.push('Pilih status operasional.')
  if (
    input.accuracy_consent !== true ||
    input.photo_consent !== true ||
    input.review_consent !== true
  )
    errors.push('Ketiga persetujuan wajib dicentang.')
  return errors
}
export function checkedMapsUrl(value: string): URL {
  if (typeof value !== 'string' || value.length > 4000) throw new Error('Tautan Maps tidak valid')
  const url = new URL(value)
  if (
    url.protocol !== 'https:' ||
    url.port ||
    url.username ||
    url.password ||
    !['www.google.com', 'google.com', 'maps.google.com', 'maps.app.goo.gl', 'goo.gl'].includes(
      url.hostname,
    )
  )
    throw new Error('Domain Maps tidak valid')
  if (url.hostname === 'goo.gl' && !url.pathname.startsWith('/maps/'))
    throw new Error('Tautan pendek bukan Maps')
  if (['www.google.com', 'google.com'].includes(url.hostname) && !url.pathname.startsWith('/maps'))
    throw new Error('Tautan bukan Maps')
  return url
}
export function mapIdentity(value: string): { maps_url: string; maps_key: string } {
  const url = checkedMapsUrl(value)
  const place = url.searchParams.get('query_place_id')
  if (place && /^[A-Za-z0-9_-]{10,250}$/.test(place))
    return {
      maps_key: `place:${place}`,
      maps_url: `https://www.google.com/maps/search/?api=1&query=Coffee&query_place_id=${place}`,
    }
  let cid = url.searchParams.get('cid')
  const decoded = decodeURIComponent(url.href)
  const ftid = decoded.match(/(?:!1s|ftid=)(0x[0-9a-f]+):(0x[0-9a-f]+)/i)
  if (ftid) cid = BigInt(ftid[2]!).toString()
  if (cid && /^[0-9]{1,30}$/.test(cid))
    return { maps_key: `cid:${cid}`, maps_url: `https://www.google.com/maps/place/?cid=${cid}` }
  const embedded = decoded.match(/!1s(ChI[A-Za-z0-9_-]{7,247})(?:!|[?&#]|$)/)
  if (embedded)
    return {
      maps_key: `place:${embedded[1]}`,
      maps_url: `https://www.google.com/maps/search/?api=1&query=Coffee&query_place_id=${embedded[1]}`,
    }
  throw new Error(
    'Tautan belum menunjuk tempat tertentu. Buka profil kedai di Google Maps, lalu salin tautan Bagikan.',
  )
}
export async function resolveMaps(value: string, fetcher: typeof fetch = fetch) {
  let url = checkedMapsUrl(value)
  for (let i = 0; i < 5; i++) {
    try {
      return mapIdentity(url.href)
    } catch {
      /* A short public Maps link may need expansion. */
    }
    if (!['maps.app.goo.gl', 'goo.gl'].includes(url.hostname) && i === 0)
      return mapIdentity(url.href)
    const response = await fetcher(url.href, {
      redirect: 'manual',
      signal: AbortSignal.timeout(6000),
    })
    await response.body?.cancel()
    const next = response.headers.get('location')
    if (response.status < 300 || response.status >= 400 || !next) break
    url = checkedMapsUrl(new URL(next, url).href)
  }
  return mapIdentity(url.href)
}
