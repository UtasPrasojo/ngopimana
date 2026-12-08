import { describe, it, expect } from 'vitest'
import { rating, winRate, errorMessage } from '../../src/utils/formatters'
import { safeUrl, validateCafe, validateImage } from '../../src/utils/validators'
const elo = (winner: number, loser: number) => {
  const delta = Math.round(32 * (1 - 1 / (1 + 10 ** ((loser - winner) / 400))) * 1e6) / 1e6
  return [winner + delta, loser - delta]
}
describe('Elo specification (production calculation lives in PostgreSQL)', () => {
  it('equal ratings', () => expect(elo(1400, 1400)).toEqual([1416, 1384]))
  it('expected winner gains less', () => expect(elo(1800, 1400)[0]).toBeCloseTo(1802.909091, 6))
  it('upset gains more', () => expect(elo(1400, 1800)[0]).toBeCloseTo(1429.090909, 6))
  it('conserves rating without floors', () => {
    for (const [a, b] of [
      [1400, 1400],
      [2200, 1200],
      [-200, -200],
      [1400.123456, 1577.654321],
    ]) {
      const [x, y] = elo(a!, b!)
      expect(x! + y!).toBeCloseTo(a! + b!, 6)
    }
  })
})
describe('display and validation', () => {
  it('rounds ratings only for display', () => expect(rating(1415.9)).toBe('1,416'))
  it('calculates actual win rate and handles empty history', () => {
    expect(winRate(0, 0)).toBe(0)
    expect(winRate(2, 3)).toBe(67)
  })
  it('rejects unsafe URL schemes', () => {
    expect(safeUrl('javascript:alert(1)')).toBe('')
    expect(safeUrl('http://example.com')).toBe('')
    expect(safeUrl('https://example.com')).toBe('https://example.com/')
  })
  it('validates name, slug and URL', () =>
    expect(
      validateCafe({
        name: '',
        slug: 'Bad Slug',
        description: null,
        address: null,
        district: null,
        image_path: null,
        google_maps_url: 'javascript:x',
        instagram_url: null,
        opening_hours: null,
        is_active: true,
      }),
    ).toHaveLength(3))
  it('rejects wrong MIME and oversized files', () => {
    expect(() => validateImage(new File(['hi'], 'x.svg', { type: 'image/svg+xml' }))).toThrow(
      'JPEG',
    )
    expect(() =>
      validateImage(new File([new Uint8Array(2097153)], 'x.png', { type: 'image/png' })),
    ).toThrow('2 MB')
  })
  it('extracts API errors safely', () => {
    expect(errorMessage({ message: 'Expired' })).toBe('Expired')
    expect(errorMessage(null)).toContain('try again')
  })
})
