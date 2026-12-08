import { describe, it, expect, vi } from 'vitest'
import { Image } from 'imagescript'
import {
  emptySubmission,
  validateSubmission,
  mapIdentity,
  resolveMaps,
} from '../../supabase/functions/_shared/submission-validation'
import { sanitizePhoto } from '../../supabase/functions/_shared/photo-validation'
const valid = () => ({
  ...emptySubmission(),
  name: 'Kedai Contoh',
  description: 'Kedai dengan area duduk terbuka dan meja kerja yang nyaman untuk pengunjung.',
  address: 'Jalan Contoh Nomor 12',
  village: 'Caturtunggal',
  district: 'Depok',
  regency: 'Sleman',
  latitude: -7.77,
  longitude: 110.38,
  maps_url: 'https://www.google.com/maps/place/?cid=123456789',
  relationship: 'visitor',
  operating_status: 'open',
  accuracy_consent: true,
  photo_consent: true,
  review_consent: true,
})
describe('proposal validation and safe Maps links', () => {
  it('requires a real region, consent and bounded fields', () => {
    expect(validateSubmission(valid())).toEqual([])
    expect(
      validateSubmission({ ...valid(), district: 'Kretek', photo_consent: false, latitude: 0 }),
    ).toHaveLength(3)
    expect(validateSubmission({ ...valid(), has_branches: true })).not.toHaveLength(0)
    expect(
      validateSubmission({ ...valid(), official_url: 'javascript:alert(1)' }),
    ).not.toHaveLength(0)
  })
  it('canonicalizes the same place from CID and Maps ftid links', () => {
    expect(mapIdentity('https://www.google.com/maps/place/Kedai/data=!1s0x123:0x7b!8m2')).toEqual(
      mapIdentity('https://www.google.com/maps/place/?cid=123'),
    )
  })
  it.each([
    'https://evil.test/maps/place/?cid=123',
    'https://www.google.com.evil.test/maps?cid=123',
    'https://user:pass@google.com/maps?cid=123',
    'http://google.com/maps?cid=123',
    'https://www.google.com/maps/search/coffee',
    'https://google.com:444/maps?cid=123',
  ])('rejects invalid or generic links %s', (value) => {
    expect(() => mapIdentity(value)).toThrow()
  })
  it('rejects a shortlink redirect to a private or unrelated host before fetching it', async () => {
    const mock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(null, { status: 302, headers: { location: 'https://127.0.0.1/private' } }),
      )
    await expect(resolveMaps('https://maps.app.goo.gl/example', mock)).rejects.toThrow()
    expect(mock).toHaveBeenCalledTimes(1)
  })
  it('resolves allowlisted redirects and limits redirect loops', async () => {
    const mock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(null, {
          status: 302,
          headers: { location: 'https://www.google.com/maps/place/?cid=123' },
        }),
      )
    expect((await resolveMaps('https://maps.app.goo.gl/example', mock)).maps_key).toBe('cid:123')
    const loop = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(null, { status: 302, headers: { location: 'https://maps.app.goo.gl/loop' } }),
      )
    await expect(resolveMaps('https://maps.app.goo.gl/example', loop)).rejects.toThrow()
    expect(loop).toHaveBeenCalledTimes(5)
  })
})
describe('production image sanitizer', () => {
  it('decodes actual pixels and re-encodes a safe JPEG without appended metadata', async () => {
    const original = await new Image(400, 300).fill(0xae304eff).encodePNG()
    const bytes = new Uint8Array(original.length + 15)
    bytes.set(original)
    bytes.set(new TextEncoder().encode('GPS-secret-test'), original.length)
    const result = await sanitizePhoto(bytes, 'image/png')
    expect(result.bytes.slice(0, 2)).toEqual(new Uint8Array([255, 216]))
    expect(new TextDecoder().decode(result.bytes)).not.toContain('GPS-secret-test')
    expect(result.hash).toMatch(/^[a-f0-9]{64}$/)
    expect((await Image.decode(result.bytes)).width).toBe(400)
  })
  it('rejects spoofed formats and undersized images', async () => {
    await expect(
      sanitizePhoto(new TextEncoder().encode('<script>bad</script>'), 'image/jpeg'),
    ).rejects.toThrow()
    const png = await new Image(10, 10).encodePNG()
    await expect(sanitizePhoto(png, 'image/png')).rejects.toThrow('minimal')
    await expect(sanitizePhoto(png, 'image/jpeg')).rejects.toThrow('format')
  })
  it('rejects oversized uploads before decoding', async () => {
    await expect(sanitizePhoto(new Uint8Array(2097153), 'image/jpeg')).rejects.toThrow('2 MB')
  })
})
