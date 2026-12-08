import process from 'node:process'
import { readFileSync, writeFileSync } from 'node:fs'
const cafes = JSON.parse(readFileSync('src/data/jogja-cafes.json', 'utf8'))
const quote = (value) => (value == null ? 'null' : `'${String(value).replaceAll("'", "''")}'`)
const columns = [
  'id',
  'name',
  'slug',
  'district',
  'address',
  'description',
  'image_path',
  'google_maps_url',
  'instagram_url',
  'opening_hours',
]
const oldSlugs = [
  'ruang-senja',
  'kopi-halaman',
  'sela-coffee',
  'titik-teduh',
  'pagi-pelan',
  'nara-brew',
  'lantai-dua',
  'kebun-kecil',
  'antara-kopi',
  'sore-studio',
  'jendela-utara',
  'rona-roastery',
]
const sql = `-- Generated from src/data/jogja-cafes.json. See docs/CAFE_SOURCES.md.
-- Real venue facts, reviewed 2026-12-03; photographs are labeled illustrations.
-- No imported Google ratings, reviews, visitor identities, or fabricated votes.
-- Retire ONLY recognizable fictional seed records; preserve all voting history.
update public.coffee_shops set is_active=false, updated_at=now()
where slug in (${oldSlugs.map(quote).join(',')})
  and description like '%Demonstration venue.%' and image_path like 'demo/%';

insert into public.coffee_shops(${columns.join(',')}) values
${cafes.map((cafe) => `(${columns.map((c) => quote(cafe[c])).join(',')})`).join(',\n')}
on conflict(slug) do nothing;
-- Existing records and ratings are deliberately not overwritten.
`
if (process.argv.includes('--check')) {
  if (readFileSync('supabase/seed.sql', 'utf8') !== sql)
    throw new Error('Seed is out of sync. Run npm run catalog:seed.')
} else writeFileSync('supabase/seed.sql', sql)
