import { describe, it, expect } from 'vitest'
import catalog from '../../src/data/jogja-cafes.json'
import { demoCafes, catalogSource } from '../../src/services/demo'
import { readFileSync } from 'node:fs'
describe('source-checked café catalog', () => {
  it('contains fifty unique real venues with provenance and Maps links', () => {
    expect(catalog).toHaveLength(50)
    expect(new Set(catalog.map((c) => c.slug)).size).toBe(50)
    for (const cafe of catalog) {
      expect(cafe.address.length).toBeGreaterThan(20)
      expect(new URL(cafe.source_url).protocol).toBe('https:')
      expect(new URL(cafe.google_maps_url).hostname).toMatch(
        /^(www\.google\.com|maps\.google\.com|maps\.app\.goo\.gl)$/,
      )
      expect(cafe.checked_on).toBe('2026-12-03')
      expect(cafe.opening_hours).toBeNull()
    }
  })
  it('never fabricates venue statistics or public ratings', () => {
    for (const c of demoCafes) {
      expect(c.elo_rating).toBe(1400)
      expect(c.total_matches + c.wins + c.losses).toBe(0)
      expect(c.rank).toBeNull()
      expect(c.image_path).toMatch(/^(illustrations|external)\//)
    }
  })
  it('does not attach outdated provenance when an administrator changes the address', () => {
    expect(catalogSource(catalog[0]!.slug, catalog[0]!.address)).toBeTruthy()
    expect(catalogSource(catalog[0]!.slug, 'New address')).toBeUndefined()
  })
  it('seed preserves history and existing records', () => {
    const sql = readFileSync('supabase/seed.sql', 'utf8')
    expect(sql).toContain('on conflict(slug) do nothing')
    expect(sql).not.toMatch(/\b(delete from|truncate|drop table)\b/i)
    expect(sql).toContain("description like '%Demonstration venue.%'")
  })
})
