# Ngopi Mana · ngopi mana.

**Dua kedai, satu pilihan hati.** A mobile-first, community-driven café discovery and Elo ranking application for Yogyakarta. The project and interface are named Ngopi Mana, with an Indonesian café-matchmaking theme. It ranks venues, never people.

## What is implemented

- Side-by-side battles, anonymous Supabase sessions, CAPTCHA integration, skip, confirmed rating changes, duplicate-submit protection and automatic next matches.
- Official Elo rankings after 10 matches; separate unranked tab, global ranks, search, district filters and server pagination.
- Explore, café detail, verified business links/hours, bounded rating history, About/privacy, skeletons, error/empty states and accessible navigation.
- Permanent-account admin login, server-side authorization, aggregate analytics, café creation/editing/deactivation, image upload/replacement.
- PostgreSQL transactions, immutable votes/history, deterministic row locking, idempotent retries, private match records and atomic account rate limits.
- Netlify SPA configuration, security headers, local fonts, lazy routes, responsive layout and reduced motion support.

The local environment now points at the supplied Supabase project with `VITE_DEMO_MODE=false`. On 3 December 2026 all four migrations and the 12-venue seed were applied to the linked project, and Anonymous Auth was enabled. Live checks confirmed catalog access, anonymous sign-in, distinct café pairing, pending-match reuse and skipping; no test votes were inserted into hosted rankings. Configure CAPTCHA and production Auth URLs before public launch. An optional explicit demo mode supports personal trial choices without modifying community Elo. The catalog contains 50 real venues with source provenance in [docs/CAFE_SOURCES.md](docs/CAFE_SOURCES.md).

Typography uses Google Fonts Knewave for the wordmark and page headlines, bundled locally with `@fontsource/knewave`. Inter handles descriptions, controls and numeric data. The design uses printed-card edges, coffee-brown type and a restrained berry accent; fonts require no third-party runtime requests.

## Architecture and stack

```text
Vue 3 / TypeScript / Vite SPA on Netlify
  ├─ Vue Router (lazy pages), Pinia (shared auth/session/notifications)
  ├─ Tailwind CSS 4 + editorial CSS, Lucide Vue Next, ApexCharts
  └─ Supabase JS SDK (publishable key only)
       ├─ Auth: anonymous voters, permanent email/password admins
       ├─ PostgreSQL RPC: authorization + transactions + Elo
       └─ Storage: public cafe-images, admin-only writes
```

API access is isolated in `src/services`. Database RPC functions own rating calculations and authorization. Pinia does not act as an authorization boundary. UI state has request-generation checks so stale responses cannot replace a newer match or listing. No separate application server is used.

Dependencies were resolved from the npm registry and pinned in `package-lock.json`; use `npm ci`. Lucide Vue Next currently carries a package deprecation notice recommending `@lucide/vue`; the requested package is retained. Review the installed ApexCharts license before a commercial launch; its licensing terms are not assumed to be MIT.

## Prerequisites

- Node.js 22.12+ and npm (Node 22 LTS recommended for deployment).
- Docker for the local Supabase stack; Supabase CLI is included as a development dependency.
- A Supabase project and Netlify account for production; GitHub for source hosting/CI.
- PostgreSQL 17 for the isolated SQL suite, or a separate disposable PostgreSQL container.

## Quick start: read-only preview

```sh
npm ci
cp .env.example .env.local
# Set VITE_DEMO_MODE=true in .env.local
npm run dev
```

Open http://localhost:5173. This mode is explicit: heart buttons record only temporary personal trial choices, never successful server votes or Elo changes. Without valid configuration or explicit demo mode, the application shows a setup error instead of silently using fake data.

## Local Supabase setup

```sh
npm ci
npx supabase start
npx supabase status
# First setup / disposable local database only: applies migrations and demo seed
npx supabase db reset
npm run db:types
```

`db reset` (local by default in the pinned CLI) destroys the LOCAL development database. Never point reset/test commands at production. Copy the local API URL and publishable/anon key into `.env.local`:

```dotenv
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_PUBLISHABLE_KEY=<local-publishable-or-anon-key>
VITE_APP_NAME=Ngopi Mana
VITE_APP_URL=http://localhost:5173
VITE_DEMO_MODE=false
VITE_TURNSTILE_SITE_KEY=
```

The legacy Supabase `anon` key is supported in `VITE_SUPABASE_PUBLISHABLE_KEY`. Never use `service_role`, `sb_secret_…`, database passwords or administrator credentials in `VITE_*`. All Vite variables are public build-time values. Real `.env` files are ignored; changing them requires restarting Vite/rebuilding Netlify.

Run `npm run dev`, then cast a vote. The seeded venues start at 1400 with zero matches. After a successful equal-rating battle the winner is 1416 and the loser is 1384.

## Database migrations

| File                            | Contents                                                                                                                                           |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `202612030001_core.sql`         | Tables, constraints, indexes, RLS, trusted admin predicate, immutable record triggers, account serialization, matchmaking, atomic Elo and skipping |
| `202612030002_public_admin.sql` | Public paginated discovery/ranking/history RPCs, admin content/analytics RPCs, explicit execution allow-list                                       |
| `202612030003_storage.sql`      | Public image bucket, 2 MB limit, accepted MIME types, administrator-only mutations                                                                 |

All identifiers are UUIDs. Timestamps use `timestamptz`. A partial unique index enforces at most one pending match per account. `total_matches = wins + losses`; both participants must differ. An insert trigger verifies vote participants and owner against the associated match. Votes and rating history reject update/delete even through ordinary privileged SQL.

For a hosted project, review migrations, back up existing data, link the intended project, and apply forward migrations:

```sh
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push --remote --dry-run
npx supabase db push --remote
```

Review the target before executing. The repository does not run these commands automatically. The seed now contains 50 source-checked real venues; review their location sources before publishing. There are no seeded votes. The seed safely deactivates only recognizable old fictional demo entries, without deleting their history, and adds new real venue records without overwriting existing slugs. Never repurpose a rated fictional café record as a real business.

`npm run db:types` regenerates the database API contract from local Supabase and only replaces the file when generation succeeds. Regenerate after schema changes and run typecheck. JSON-returning RPCs additionally have explicit application models in `src/types`.

## Authentication and CAPTCHA

1. Enable **Anonymous Sign-ins** in Supabase Auth. Anonymous sessions use the authenticated database role but never gain admin privileges.
2. Set Auth Site URL to the deployed Netlify HTTPS URL. Add only required development/production redirect URLs; remove unused preview domains. Email/password sign-in here does not depend on email callbacks, but account recovery does.
3. Disable public email signup if only administrators need permanent accounts. Create admins through the trusted dashboard.
4. For production, enable Supabase Auth CAPTCHA with Cloudflare Turnstile. Store the Turnstile **secret only in Supabase Auth configuration**; set `VITE_TURNSTILE_SITE_KEY` to its public site key. Allow your production hostname in Turnstile. Both anonymous creation and password login send the token.
5. Retain/tune Supabase Auth IP-based signup rate limits and monitor auth growth. The local configuration permits anonymous auth without CAPTCHA for automated development; production must enable it.

The CAPTCHA script is the only external script origin allowed by the CSP. Its challenge must succeed before a new session is created. Existing sessions are reused by the auth service. If a CAPTCHA token expires after a failed sign-in, complete a fresh challenge before retrying.

See the primary [Supabase anonymous auth documentation](https://supabase.com/docs/guides/auth/auth-anonymous) for the difference between anonymous accounts and the public `anon` key, CAPTCHA, and signup rate controls.

## Secure administrator setup

Create a permanent email/password account in **Supabase Dashboard → Authentication → Users**, with a strong password and verified email. Obtain its UUID. In the trusted SQL editor, grant only that permanent account:

```sql
insert into public.admin_users(user_id)
select id from auth.users
where id = 'REPLACE-WITH-ADMIN-UUID'::uuid
  and is_anonymous = false;
```

No frontend/admin API can assign this role. Membership is never read from user-editable metadata. Even an anonymous account accidentally inserted into `admin_users` fails authorization. Use `/admin/login`. To revoke access, delete its membership with trusted SQL; subsequent admin RPCs check membership again. An administrator cannot directly alter ratings or votes.

## Storage and image workflow

Migration 003 creates `cafe-images` with public reads, accepted `image/jpeg`, `image/png`, `image/webp`, and 2 MB upload limits. The browser validates type/size, uses a unique UUID object name, and Storage enforces limits and admin RLS. Uploaded images are never rendered as HTML.

Replacement uploads the new object, saves the café record, then removes the old object. If saving fails or its response is lost, the new upload is retained: the database may already have committed it. Review the listing before retrying; orphan cleanup removes it only if unreferenced. If cleanup fails, the UI reports it. Storage and PostgreSQL are not one distributed transaction: a periodic trusted operator should list bucket objects, compare with `coffee_shops.image_path`, and delete only unreferenced objects older than 24 hours after review. Never delete a referenced object; retain a grace period for in-flight edits. Use unique images per café to avoid deleting an object shared with another record.

The catalog now resolves 50 venue-specific external photos through a curated registry. All 50 catalog entries have a venue-specific photo reference. Failed images use a clearly labeled local placeholder; generic Unsplash café photographs have been removed. Photo credits and source links appear on detail pages. See [photo provenance and replacement workflow](docs/PHOTO_SOURCES.md). External publication and attribution do not establish reproduction permission; secure permission or use owner uploads for long-term production assets. External hosts can fail or block hotlinks; the image component falls back safely.

## Elo and matchmaking

For winner rating `Rw` and loser `Rl`:

```text
Ew = 1 / (1 + 10^((Rl - Rw)/400))
delta = round(32 × (1 - Ew), 6)
Rw' = Rw + delta
Rl' = Rl - delta
```

The same six-decimal delta is added and subtracted, conserving the total exactly at stored precision. There are no artificial rating floors/ceilings. Display rounding never changes stored values. Each confirmed vote creates two history rows and increments both participants' counters in one transaction.

The transaction serializes the voter with an advisory lock, locks the match, checks ownership/status/limits, then locks café rows in UUID order. A successful retry returns the original history, even after subsequent matches. A different winner on the same completed match is rejected. Expiration is rechecked after café locks. There is no optimistic rating update.

`matchmaking_config` is trusted-DB-only configuration: 60% similar-rating, 25% underexposed and 15% exploration, a 200-point window, and 10 recently displayed pairs. Existing valid pending matches are reused. Candidate sorting is bounded (40–80 records per indexed pool), with recent-pair avoidance prioritized and an underexposed fallback. Exploration is a bounded sample rather than uniform random sorting over the whole catalog; this trades exact uniformity for predictable query work. At very large scale, add a maintained sampling pool and inspect query plans.

## Security and privacy

- All seven application tables have RLS. Public table reads expose only active café records. Private match/vote/admin tables have no client grants. Public history RPCs omit vote/account identifiers.
- Mutations are RPC-only; identity comes from `auth.uid()`. Security-definer functions use an empty `search_path` and schema-qualified objects. PUBLIC/anon/authenticated function rights are revoked and only intended entry points are re-granted. Internal helpers remain inaccessible.
- All application roles, including admins, cannot directly insert/update votes or ratings. Admin content APIs whitelist editable fields, ignoring client-provided rating/counter values.
- Vote limit: 10 per rolling minute and 100 per UTC day. Creation and skip each allow 20 per minute / 500 per UTC day. Checks and writes share the account lock, preventing concurrent bypass. Retries of committed votes do not consume another allowance.
- Anonymous accounts are pseudonymous, not untraceable. Clearing storage or using another device can obtain another account. CAPTCHA and signup IP limits mitigate this; account limits alone cannot stop coordinated manipulation. No invasive fingerprinting is used.
- No voter IDs are shown publicly or in admin aggregate analytics. Infrastructure providers may retain security logs/IPs. Establish a production retention policy, operator contact and privacy request process before public launch. Do not delete Auth accounts with voting history blindly: foreign keys intentionally preserve integrity.
- A trusted scheduled task may purge `action_events` older than two days; keep current UTC-day events. Pending matches expire on the next request, and submit checks timestamps independently. Private match retention should preserve completed vote references and enough recent pair records.
- Netlify headers block framing, object embeds and unsafe URL bases. CSP permits Supabase, Turnstile and demo images; tighten wildcard Supabase hosts to your project and add a custom Supabase domain if used. Inline styles are permitted for chart/widget runtime styles, not arbitrary inline scripts. User content never uses `v-html`.

## Tests and checks

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
npm run test:e2e:api
```

Install a browser if needed: `npx playwright install chromium`. Playwright launches local servers on 5183 (isolated explicit demo) and 5174 (real SDK with mocked HTTP transport). It tests desktop Chromium and an iPhone-sized Chromium viewport; this is not physical-device or WebKit testing.

The API browser suite verifies anonymous-session creation, committed-result rendering, automatic next/skip, failure behavior, admin login/analytics/chart and editing with a **mocked Supabase transport**. It is not evidence of a hosted Supabase auth/storage deployment. The SQL suite executes the actual migrations on PostgreSQL and uses minimal Auth/Storage schemas for compatibility; it verifies SQL/RLS, not the Supabase GoTrue/Storage HTTP services.

For real concurrent SQL tests, use an **isolated disposable** database named `ngopi_mana_test` on localhost:

```sh
createdb ngopi_mana_test
TEST_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/ngopi_mana_test npm run test:db
```

The suite rejects remote hosts and other database names, then resets public/auth/storage schemas in that test database. It covers migration execution, matchmaking, Elo examples/conservation, retries, expired/foreign/invalid votes, real concurrent votes, history consistency, minute/day limits, grants/RLS, immutable records, and permanent-admin/storage authorization. Without `TEST_DATABASE_URL`, database tests are explicitly skipped, not reported as passing.

For CI, `.github/workflows/ci.yml` provisions PostgreSQL 17, runs these checks and both browser suites, and uploads failure traces. A final staging smoke test must also use real Supabase Auth, Turnstile and Storage: anonymous sign-in → vote → retry → leaderboard → permanent-admin login → upload/replace/deactivate → non-admin rejection.

## Netlify and GitHub deployment

```sh
# If this directory is not already a Git checkout:
git init
git add .
git commit -m "Build Ngopi Mana MVP"
# Create your GitHub repository, add its origin, and push.
```

Import that repository in Netlify. `netlify.toml` sets `npm run build`, `dist`, SPA fallback and security headers. Set:

| Variable                        | Production value                          |
| ------------------------------- | ----------------------------------------- |
| `VITE_SUPABASE_URL`             | Project HTTPS API URL                     |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Public publishable/legacy anon key        |
| `VITE_APP_NAME`                 | Ngopi Mana                                |
| `VITE_APP_URL`                  | Canonical Netlify/custom-domain HTTPS URL |
| `VITE_DEMO_MODE`                | **false**                                 |
| `VITE_TURNSTILE_SITE_KEY`       | Public Turnstile site key                 |

Configure Supabase Auth Site URL/redirects and Turnstile allowed hostnames for the same domain. Apply migrations before releasing the client. Disable or protect preview deployments that point at production. Direct navigation to `/leaderboard`, `/cafes/:slug` and `/admin` resolves through the SPA fallback; the server still enforces authorization independently of routing.

Build locally with `npm run build`; inspect via `npm run preview`. Optional manual Netlify CLI deployment after authentication: `npx netlify-cli deploy --build --prod`. No service-role key is needed in Netlify.

### Initial setup without a logged-in CLI

For a new Supabase project, open SQL Editor and run the contents of `supabase/setup-new-project.sql`. It bundles all four migrations and the real venue seed in one transaction, rejects an existing `coffee_shops` installation, and never drops data. Then enable **Authentication → Sign In / Providers → Anonymous Sign-Ins** (dashboard labels may vary). Restart Vite and run `npm run backend:check`. The public key cannot perform schema creation. Do not share a service-role key in chat or put it in the frontend. For existing installations, apply only pending versioned migrations and run `supabase/seed.sql` as a reviewed data update. The setup script does not record CLI migration history; baseline it before subsequently adopting CLI deployment.

## Directory structure

```text
src/
  assets/main.css
  components/{common,cafe}/
  composables/{useBattle,useListing}.ts
  layouts/{PublicLayout,AdminLayout}.vue
  lib/supabase.ts
  pages/                      # Battle, leaderboard, explore, detail, about, 404
    admin/                    # Login, analytics, café editor
  router/{index,guards}.ts
  services/                   # Auth, battle, cafés, rankings, admin, explicit demo
  stores/                     # Shared auth, session counts and notifications
  types/                      # Database contract and typed RPC result models
  utils/                      # Formatting, safe URLs and input/image validation
  App.vue
  main.ts
supabase/
  config.toml
  migrations/                 # Four ordered migrations
  seed.sql                    # 50 real venues, source provenance, zero fabricated votes
scripts/generate-types.mjs
public/cafe-placeholder.svg
tests/{unit,integration,e2e,e2e-api}/
.github/workflows/ci.yml
netlify.toml
IMPLEMENTATION.md
```

## Known limitations and roadmap

- Hosting, real Auth/CAPTCHA/Storage integration and deployment URLs need your accounts/configuration. No live remote database was changed.
- Anonymous-account abuse and community sampling bias remain limitations, not solvable by Elo alone. Add operational alerts and moderation once real traffic exists.
- Demo photos depend on an external host. Verified image rights, optimized venue assets, production privacy contact and retention policy are operator responsibilities.
- Analytics use server-side aggregation over indexed votes, appropriate for an MVP; larger deployments should add daily rollups and load testing.
- Latest history is capped at 100 points in the UI (RPC also supports bounded pages). Leaderboard pagination uses stable offset ordering and can shift between requests as live votes arrive.
- The lazy ApexCharts line-chart chunk is approximately 604 KB raw / 177 KB gzip and triggers Vite’s size advisory; it is excluded from the battle page.
- No Lighthouse score is claimed without an actual measurement on representative hosting. Charts load only on detail/admin routes; font subsets and images should be profiled on target devices.
- Future work: verified venue ownership, moderation/reporting, operational abuse dashboards, archival sampling/analytics, image variants and accessible tabular chart exports.

Catalog expansion: 38 sourced venues were added to the original 12 on 3 December 2026. Selection reflects editorial coverage and public directories, not a verified Google top-rating list. Existing café records and Elo history are preserved by conflict-safe insertion. 50 venue-specific external photo references have been added; see docs/PHOTO_SOURCES.md for provenance and rights limitations.

For an existing installation, verify the catalog count after a seed update. CLI 3.5.0 may only update the seed hash on `db push --include-seed`. To apply the reviewed idempotent catalog explicitly, run `npx supabase db query --remote --file supabase/seed.sql` and confirm the intended target, then `npm run backend:check`. This inserts missing slugs without overwriting existing venue data.

## Community café proposals

Users can propose a café at `/suggest` after verifying their email at `/account`. Proposals remain private until an administrator reviews them at `/admin/submissions`. Required evidence includes an identifiable Maps place, address, pin, two distinct sanitized photos and consent. Server-side limits allow two attempts per UTC day and five outstanding proposals. Users can correct proposals returned by an administrator. Approved cafés enter the existing matchmaking pool with 1,400 Points.

See [community submission setup, privacy, tests and operational limits](docs/COMMUNITY_SUBMISSIONS.md). Turnstile configuration is mandatory before submissions open. Admin login remains `/admin/login`; no default password is distributed. Set your own password from `/account` after following the verification email.
