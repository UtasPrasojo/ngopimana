import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import photos from '../../src/data/cafe-photos.json'
import catalog from '../../src/data/jogja-cafes.json'
import { cafePhoto } from '../../src/services/photo.service'

describe('curated venue photos', () => {
  it('resolves only known external identifiers and leaves administrator uploads alone', () => {
    expect(cafePhoto('external/couvee-seturan')?.credit).toContain('Couvee')
    for (const path of [
      null,
      'external/unknown',
      'external/__proto__',
      'https://evil.test/a',
      'cafes/admin.webp',
    ]) {
      expect(cafePhoto(path)).toBeUndefined()
    }
  })
  it('assigns distinct photos with source attribution and deployable origins', () => {
    expect(catalog.every((c) => cafePhoto(c.image_path))).toBe(true)
    const headers = readFileSync('netlify.toml', 'utf8')
    expect(new Set(Object.values(photos).map((p) => p.url)).size).toBe(Object.keys(photos).length)
    for (const [slug, photo] of Object.entries(photos)) {
      expect(catalog.find((c) => c.slug === slug)?.image_path).toBe(`external/${slug}`)
      expect(new URL(photo.url).protocol).toBe('https:')
      expect(new URL(photo.source_url).protocol).toBe('https:')
      expect(headers).toContain(new URL(photo.url).origin)
      expect(photo.credit.length).toBeGreaterThan(3)
    }
  })
  it('restricts database photo updates to original placeholders without changing scores', () => {
    const sql =
      readFileSync('supabase/data/20261203_catalog_photos.sql', 'utf8') +
      readFileSync('supabase/data/20261203_complete_catalog_photos.sql', 'utf8')
    expect(sql.match(/update public.coffee_shops/g)).toHaveLength(Object.keys(photos).length)
    expect(sql.match(/and image_path = 'illustrations\//g)).toHaveLength(Object.keys(photos).length)
    expect(sql).not.toMatch(/set\s+(elo_rating|wins|losses|total_matches)|delete from|truncate/i)
  })
})
