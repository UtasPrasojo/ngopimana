# Ngopi Mana implementation

## Plan

Build a Vue SPA with a dark editorial design, a Supabase PostgreSQL authority for all voting, and administrator-only content management. Keep demo discovery explicit and never simulate committed votes. Deploy the static client to Netlify; provision Supabase separately.

## Checklist

- [x] Initialize strict Vue/TypeScript, design system, reusable components
- [x] Schema, constraints, RLS, storage and secure administrator checks
- [x] Atomic Elo, idempotency, matchmaking and account rate limits
- [x] Typed services, authentication, shared state and CAPTCHA
- [x] Battle, discovery, leaderboard, detail and about pages
- [x] Admin sign-in, analytics, café editing and image management
- [x] Unit, database integration and browser tests
- [x] Typecheck, lint, build and security verification
- [x] Deployment configuration and reproducible documentation

## Initial inspection

The supplied directory was empty and was not a Git checkout. Node 26.7.0 and npm 11.19.0 are available. No Supabase CLI was found in PATH. No existing source or user changes were overwritten.

## Verification results — 2026-12-03

- TypeScript strict typecheck: passed.
- ESLint: passed with no warnings.
- Unit tests: 10 passed.
- PostgreSQL 17 integration tests: 21 passed against an isolated local database. All three migrations executed; repeated seed execution was tested.
- Public Playwright tests: 10 passed across desktop and mobile Chromium.
- Connected-client Playwright tests: 8 passed across desktop and mobile, using a mocked Supabase HTTP transport.
- Production build with demo disabled and public placeholder configuration: passed. Vite warns about the lazy ApexCharts chunk (~604 KB raw / 177 KB gzip); it is not loaded by the battle page.
- Database types generated using Supabase CLI 3.5.0 from the migrated PostgreSQL database; typecheck passed afterward.
- Desktop and mobile screenshots inspected. Local files: artifacts/battle-desktop.png and artifacts/battle-mobile.png (ignored by Git).
- npm installation audit reported zero vulnerabilities at installation time.

## Security checks executed

Real SQL tests covered anonymous/permanent non-admin/admin permissions, direct-write denial, private-record read denial, anonymous-admin rejection, internal-helper execution denial, immutable records, storage policy authorization, foreign/expired/inactive match rejection, duplicate/conflicting retries, concurrent duplicate and shared-café votes, rating conservation, history consistency, minute/day vote limits, action creation limits, and official ranking eligibility.

## Remaining operator configuration

Provision Supabase; apply reviewed migrations; enable anonymous auth and production CAPTCHA/signup controls; configure public environment values; create a permanent admin through trusted operations; replace demo listings with verified venues and licensed assets; configure Netlify, Auth redirect URLs, GitHub and production privacy/retention operations. No remote database, repository or hosting deployment was changed.

Hosted Auth/CAPTCHA/Storage services have not been end-to-end tested. SQL tests use minimal compatibility schemas, while browser API tests use controlled HTTP responses. No Lighthouse score or external security audit is claimed. README documents anonymous-account abuse limits, asset cleanup, chart size and operational boundaries.

## Revision: Ngopi Mana / café matchmaking

Plan: replace all product branding, introduce an Indonesian café-matchmaking visual theme, replace the preview catalog with source-checked real venues and Maps links, preserve server-only Elo voting, make the missing-backend state understandable, and verify public/admin UI regressions.

- [x] Real venue catalog with source URLs, review dates, conservative factual descriptions and explicit illustrative assets.
- [x] Idempotent SQL seed for real venues; retire only matching old fictional seed entries without deleting history.
- [x] Ngopi Mana branding and Indonesian public pages with rose/plum café-matchmaking design.
- [x] Useful preview interaction without claiming a real community vote; explain backend setup.
- [x] Typecheck, lint, unit/browser tests, production build and visual review.


## Revision: Knewave and hosted Supabase — 2026-12-03

- Linked the authorized Supabase project; inspected migration dry run, then applied migrations 001–004 and the real café seed without deleting records.
- Enabled only `auth.enable_anonymous_sign_ins` through a minimal configuration; preserved all other hosted settings.
- Hosted public catalog returns 12 cafés. Anonymous sign-in, distinct pairing, hidden pre-vote Elo, pending reuse and skip succeeded. No hosted test votes were submitted.
- Replaced Space Grotesk with locally bundled Google Fonts Knewave for the logo/headlines. Kept Inter for reading and numerical data; removed decorative hero hearts, feature pills, and excess rounded styling.
- Typecheck, ESLint, 14 unit tests, 10 public browser tests and 8 mocked API browser tests passed. Production build passed; existing lazy chart chunk warning remains.
- Inspected desktop/mobile screenshots with Knewave. Browser API tests use mocks; live smoke checks use the actual hosted Supabase service.
- Public production launch still requires CAPTCHA/signup abuse configuration, production Auth URLs, a trusted permanent admin account, licensed venue-specific photos, and frontend deployment.

- Final verification: all 21 isolated PostgreSQL integration tests passed; hosted RLS is enabled on all seven application tables; hosted vote count remained zero. Live local UI displayed two cafés with no demo banner and computed `Knewave` typography.


## Expansion to 50 real cafés — 2026-12-03

- [x] Review 38 additional named venues and branches with public source URLs and location references.
- [x] Add catalog entries and regenerate idempotent seed/setup SQL; retain existing records and Elo.
- [x] Update About and Explore to explain the catalog and ranking source; extend pagination coverage.
- [x] Run checks and verify hosted catalog insertion.

This is editorial curation, not a Google highest-rating dataset. No Google ratings, reviews, hours or unlicensed venue photos were imported. Some addresses are street/locality-level where source detail conflicts.

Expansion verification: 14 unit, 21 isolated PostgreSQL integration, 10 public browser and 8 mocked API browser tests passed (53 total). Typecheck, lint, catalog consistency and build passed. Local PostgreSQL initially failed to start on occupied port 5432; rerunning on dedicated 55432 passed. Hosted SQL and REST both returned 50 active cafés; the fingerprint of the original 12 complete records stayed `05ddc68a00a52d1b982d09efd09b68f4`. Live UI search and source-link checks passed. CLI db push updated the seed hash only; the reviewed idempotent SQL was then explicitly executed using db query.

## Community submissions — 2026-12-08

Plan: separate private proposals from the public catalog; verified email accounts submit two validated photos and a location; an administrator reviews each proposal before publication.

- [x] Versioned schema, private storage, rate limits and moderation transactions
- [x] Edge validation: CAPTCHA, Maps URL normalization, image decoding/metadata removal
- [x] Verified-email account access, proposal form, own status and correction flow
- [x] Administrator review, duplicate checks and controlled publication
- [x] Database, validation and browser tests; generated database types
- [x] Backend deployment and setup documentation; verify administrator availability

Verification — community submissions:
- 30 unit tests passed, including the production image sanitizer and safe Maps normalization.
- 30 isolated PostgreSQL integration tests passed, including concurrent quota/approval, private access, duplicate and revision checks.
- 10 submission UI tests, 16 public UI tests and 8 existing connected-client UI tests passed across desktop/mobile. Auth/Storage/Edge/CAPTCHA transports are mocked in UI suites.
- Typecheck, lint, production build and Deno Edge Function typecheck passed. Existing ApexCharts chunk warning remains.
- Migration 202612080001 and both Edge Functions deployed to the linked Supabase project.
- Production read-only checks: configuration GET 200; unauthenticated submission POST 401; unpublished photo GET 404; anonymous table access 401.
- Admin email link sent and designated permanent-account membership granted; email confirmation and personal password setup remain with the owner.
- Manual prerequisite: Turnstile site key in frontend and matching TURNSTILE_SECRET_KEY in Edge Function secrets. Submission endpoint intentionally remains closed until configured. Frontend Netlify deployment is not performed.
