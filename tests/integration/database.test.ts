import { beforeAll, afterAll, beforeEach, describe, it, expect } from 'vitest'
import postgres from 'postgres'
import { readFileSync, readdirSync } from 'node:fs'
const url = process.env.TEST_DATABASE_URL
const sql = url ? postgres(url, { max: 12, onnotice: () => {} }) : null
const u = '10000000-0000-4000-8000-000000000001',
  other = '10000000-0000-4000-8000-000000000002',
  admin = '10000000-0000-4000-8000-000000000003'
const a = '20000000-0000-4000-8000-000000000001',
  b = '20000000-0000-4000-8000-000000000002'
type Match = {
  match_id: string
  coffee_shop_a: { id: string; elo_rating?: number }
  coffee_shop_b: { id: string }
}
type Result = {
  winner_id: string
  ratings: { coffee_shop_id: string; rating_before: number; rating_after: number }[]
}
async function asUser<T>(user: string, query: string, role = 'authenticated'): Promise<T> {
  return (await sql!.begin(async (tx) => {
    await tx.unsafe(`set local role ${role}`)
    await tx`select set_config('request.jwt.claim.sub',${user},true)`
    const rows = await tx.unsafe(query)
    return rows[0]?.result as T
  })) as T
}
const match = () => asUser<Match>(u, 'select public.get_next_match() as result')
const vote = (m: string, winner = a, user = u) =>
  asUser<Result>(user, `select public.submit_vote('${m}','${winner}') as result`)
// This suite intentionally resets ONLY a disposable database with an explicit test marker.
describe.skipIf(!url)('PostgreSQL transactions, permissions and concurrency', () => {
  beforeAll(async () => {
    const parsed = new URL(url!)
    if (
      !['localhost', '127.0.0.1'].includes(parsed.hostname) ||
      !parsed.pathname.endsWith('/ngopi_mana_test')
    )
      throw new Error('Use a disposable local database named ngopi_mana_test')
    await sql!
      .unsafe(`drop schema if exists public cascade; drop schema if exists auth cascade; drop schema if exists storage cascade; create schema public; create schema auth; create schema storage;
 do $$ begin create role anon nologin; exception when duplicate_object then null; end $$;
 do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;
 grant usage on schema public,auth,storage to anon,authenticated;
 create table auth.users(id uuid primary key,is_anonymous boolean not null default true);
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);
 alter table storage.objects enable row level security;grant select,insert,update,delete on storage.objects to anon,authenticated;`)
    for (const file of readdirSync('supabase/migrations').sort())
      await sql!.unsafe(readFileSync(`supabase/migrations/${file}`, 'utf8'))
  }, 30000)
  beforeEach(async () => {
    await sql!.unsafe(
      'truncate public.rating_history,public.votes,public.matches,public.action_events,public.coffee_shops,public.admin_users,auth.users cascade',
    )
    await sql!`insert into auth.users(id,is_anonymous) values(${u},true),(${other},false),(${admin},false)`
    await sql!`insert into public.admin_users(user_id) values(${admin})`
    await sql!`insert into public.coffee_shops(id,name,slug,district) values(${a},'Alpha','alpha','Depok'),(${b},'Beta','beta','Jetis')`
  })
  afterAll(async () => {
    await sql?.end()
  })
  it('returns distinct active cafés, hides Elo and reuses a pending match', async () => {
    const m = await match()
    expect(m.coffee_shop_a.id).not.toBe(m.coffee_shop_b.id)
    expect(m.coffee_shop_a.elo_rating).toBeUndefined()
    expect((await match()).match_id).toBe(m.match_id)
  })
  it('gracefully handles fewer than two cafés', async () => {
    await sql!`update public.coffee_shops set is_active=false where id=${b}`
    expect(await match()).toBeNull()
  })
  it('equal rating vote is atomic and creates exactly two history rows', async () => {
    const m = await match()
    const result = await vote(m.match_id)
    expect(result.ratings.find((r) => r.coffee_shop_id === a)?.rating_after).toBe(1416)
    expect(result.ratings.find((r) => r.coffee_shop_id === b)?.rating_after).toBe(1384)
    const [row] =
      await sql!`select sum(elo_rating)::float as total,sum(total_matches)::int as matches from public.coffee_shops`
    expect(row).toMatchObject({ total: 2800, matches: 2 })
    expect(await sql!`select * from public.rating_history`).toHaveLength(2)
  })
  it.each([
    [1800, 1400, 1802.909091],
    [1400, 1800, 1429.090909],
  ])('handles ratings %s vs %s', async (w, l, expected) => {
    await sql!`update public.coffee_shops set elo_rating=${w} where id=${a}`
    await sql!`update public.coffee_shops set elo_rating=${l} where id=${b}`
    const result = await vote((await match()).match_id)
    expect(result.ratings.find((r) => r.coffee_shop_id === a)?.rating_after).toBeCloseTo(
      expected,
      6,
    )
    expect(result.ratings.reduce((n, r) => n + r.rating_after, 0)).toBeCloseTo(w + l, 6)
  })
  it('returns original result for retry, rejects conflicting retry', async () => {
    const m = await match()
    const first = await vote(m.match_id)
    expect(await vote(m.match_id)).toEqual(first)
    await expect(vote(m.match_id, b)).rejects.toThrow('Conflicting')
    expect(await sql!`select * from public.votes`).toHaveLength(1)
  })
  it('rejects expired and foreign matches', async () => {
    const m = await match()
    await expect(vote(m.match_id, a, other)).rejects.toThrow('Match not found')
    await sql!`update public.matches set created_at=now()-interval '20 minutes',expires_at=now()-interval '10 minutes' where id=${m.match_id}`
    await expect(vote(m.match_id)).rejects.toThrow('expired')
    expect((await match()).match_id).not.toBe(m.match_id)
  })
  it('rejects absent authentication, invalid winner and inactive venues', async () => {
    await expect(asUser('', 'select public.get_next_match() as result')).rejects.toThrow(
      'Authentication',
    )
    const m = await match()
    await expect(vote(m.match_id, other)).rejects.toThrow('Invalid winner')
    await sql!`update public.coffee_shops set is_active=false where id=${b}`
    await expect(vote(m.match_id)).rejects.toThrow('no longer active')
  })
  it('skipping is idempotent and never changes ratings', async () => {
    const m = await match()
    for (let i = 0; i < 2; i++)
      await asUser(u, `select public.skip_match('${m.match_id}') as result`)
    expect(await sql!`select * from public.votes`).toHaveLength(0)
    expect((await match()).match_id).not.toBe(m.match_id)
  })
  it('serializes concurrent duplicate submissions', async () => {
    const m = await match()
    const results = await Promise.all(Array.from({ length: 8 }, () => vote(m.match_id)))
    expect(new Set(results.map((r) => JSON.stringify(r))).size).toBe(1)
    expect(await sql!`select * from public.votes`).toHaveLength(1)
  })
  it('locks shared cafés across concurrent users and conserves rating', async () => {
    const m = await match()
    const n = await asUser<Match>(other, 'select public.get_next_match() as result')
    await Promise.all([vote(m.match_id, a), vote(n.match_id, b, other)])
    const rows = await sql!`select * from public.coffee_shops`
    expect(rows.every((r) => r.total_matches === 2 && r.wins === 1 && r.losses === 1)).toBe(true)
    expect(rows.reduce((sum, r) => sum + Number(r.elo_rating), 0)).toBe(2800)
    expect(await sql!`select * from public.rating_history`).toHaveLength(4)
  })
  it('atomically enforces ten votes per minute', async () => {
    for (let i = 0; i < 10; i++) await vote((await match()).match_id)
    const m = await match()
    await expect(vote(m.match_id)).rejects.toThrow('Vote limit')
    expect(await sql!`select * from public.votes`).toHaveLength(10)
  })
  it('enforces daily limit separately from minute limit', async () => {
    await sql!.unsafe('alter table public.votes disable trigger immutable_votes')
    try {
      for (let i = 0; i < 100; i++) {
        await vote((await match()).match_id)
        await sql!.unsafe(
          "update public.votes set created_at=date_trunc('day',now() at time zone 'UTC') at time zone 'UTC'; delete from public.action_events",
        )
      }
    } finally {
      await sql!.unsafe('alter table public.votes enable trigger immutable_votes')
    }
    await expect(vote((await match()).match_id)).rejects.toThrow('Vote limit')
  })
  it('limits creation and skips and never creates two pending matches', async () => {
    const same = await Promise.all(Array.from({ length: 5 }, () => match()))
    expect(new Set(same.map((m) => m.match_id)).size).toBe(1)
    for (let i = 0; i < 20; i++) {
      const m = await match()
      await asUser(u, `select public.skip_match('${m.match_id}') as result`)
    }
    await expect(match()).rejects.toThrow('rate limit')
  })
  it('RLS and grants reject direct writes and private data reads for all app roles', async () => {
    for (const user of [u, other, admin]) {
      for (const table of ['votes', 'matches', 'rating_history', 'admin_users', 'action_events'])
        await expect(asUser(user, `select * from public.${table}`)).rejects.toThrow(
          'permission denied',
        )
      await expect(asUser(user, `update public.coffee_shops set elo_rating=9999`)).rejects.toThrow(
        'permission denied',
      )
      await expect(
        asUser(user, `insert into public.admin_users(user_id) values('${other}')`),
      ).rejects.toThrow('permission denied')
    }
    await sql!`update public.coffee_shops set is_active=false where id=${b}`
    expect(await asUser(u, 'select count(*)::int as result from public.coffee_shops')).toBe(1)
    expect(
      await asUser('', 'select count(*)::int as result from public.coffee_shops', 'anon'),
    ).toBe(1)
  })
  it('denies internal helper execution and immutable record modification', async () => {
    await expect(asUser(u, 'select public.lock_voter() as result')).rejects.toThrow(
      'permission denied',
    )
    await vote((await match()).match_id)
    await expect(sql!`update public.votes set winner_id=${b}`).rejects.toThrow('immutable')
    await expect(sql!`delete from public.rating_history`).rejects.toThrow('immutable')
  })
  it('only permanent admins can manage content and storage', async () => {
    const query = `select public.admin_save_cafe('{"name":"New","slug":"new"}') as result`
    await expect(asUser(u, query)).rejects.toThrow('Administrator')
    await expect(asUser(other, query)).rejects.toThrow('Administrator')
    await sql!`insert into public.admin_users(user_id) values(${u})`
    expect(await asUser(u, 'select public.is_admin() as result')).toBe(false)
    expect(await asUser<string>(admin, query)).toBeTruthy()
    for (const user of [u, other])
      await expect(
        asUser(
          user,
          "insert into storage.objects(bucket_id,name) values('cafe-images','test.webp')",
        ),
      ).rejects.toThrow('row-level security')
    await asUser(
      admin,
      "insert into storage.objects(bucket_id,name) values('cafe-images','test.webp')",
    )
  })
  it('validates DB constraints and excludes fake rankings', async () => {
    await expect(sql!`update public.coffee_shops set wins=1 where id=${a}`).rejects.toThrow(
      'check constraint',
    )
    await expect(
      sql!`update public.coffee_shops set google_maps_url='javascript:alert(1)'`,
    ).rejects.toThrow('check constraint')
    const ranked = await asUser<{ items: unknown[] }>(
      u,
      'select public.get_leaderboard() as result',
    )
    expect(ranked.items).toHaveLength(0)
  })
  it('publishes bounded aggregate history without voter IDs', async () => {
    await vote((await match()).match_id)
    const history = await asUser<Record<string, unknown>[]>(
      u,
      `select public.get_rating_history('${a}') as result`,
    )
    expect(history).toHaveLength(1)
    expect(history[0]).not.toHaveProperty('vote_id')
    expect(history[0]).not.toHaveProperty('voter_id')
  })
  it('real-venue seed is reproducible and has no votes; lists paginate', async () => {
    const seed = readFileSync('supabase/seed.sql', 'utf8')
    await sql!.unsafe(seed)
    await sql!.unsafe(seed)
    const first = await asUser<{ items: { id: string }[]; total: number }>(
      u,
      'select public.get_cafes() as result',
    )
    const second = await asUser<{ items: { id: string }[] }>(
      u,
      'select public.get_cafes(2) as result',
    )
    const last = await asUser<{ items: { id: string }[] }>(u, 'select public.get_cafes(5) as result')
    expect(last.items).toHaveLength(4)
    expect(first.total).toBe(52)
    expect(first.items).toHaveLength(12)
    expect(second.items).toHaveLength(12)
    expect(new Set([...first.items, ...second.items].map((c) => c.id)).size).toBe(24)
    expect(await sql!`select * from public.votes`).toHaveLength(0)
  })
  it('official rankings become eligible only after ten completed matches', async () => {
    for (let i = 0; i < 10; i++) await vote((await match()).match_id)
    const result = await asUser<{ items: { id: string; rank: number; total_matches: number }[] }>(
      u,
      'select public.get_leaderboard() as result',
    )
    expect(result.items.map((c) => c.id)).toEqual([a, b])
    expect(result.items.map((c) => c.rank)).toEqual([1, 2])
    expect(result.items.every((c) => c.total_matches === 10)).toBe(true)
  })
})
