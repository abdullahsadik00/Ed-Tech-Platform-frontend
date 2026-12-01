# Project Status

**Last updated:** 2026-11-30 · **Merged to `main` (deploying):** Phase 0, Phase 1 and Phase 2 multi-tenancy in both repos, and the landing page. Course editing and reordering merged (FE #14, #15, BE #3). E2E in CI merged (FE #16, BE #4). Privacy baseline: legal pages (FE #17) and API (BE #11) merged; **on branch:** `feature/settings-privacy` (Settings).
**Stage:** B2C learning-loop MVP with production-grade identity. **Not multi-tenant yet.**
**Standards:** `CLAUDE.md` (both repos). **Full assessment:** `docs/audit/`, `docs/ENTERPRISE_READINESS.md`, `docs/ENTERPRISE_ROADMAP.md`.

## Readiness scores (0–5, evidence-based; method in `docs/ENTERPRISE_READINESS.md`)

| | Arch | Security | Backend | Frontend | DB | UX | Testing | DevOps | Scale | Product | **Overall** |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Audit baseline | 2.0 | 1.0 | 2.5 | 2.0 | 2.0 | 2.0 | 2.0 | 1.5 | 2.0 | 1.0 | **1.8** |
| After Phase 0 | 2.0 | 2.0 | 2.5 | 2.5 | 2.0 | 2.0 | 2.5 | 2.0 | 2.0 | 1.0 | **2.1** |
| After Phase 1 (branch) | 2.5 | 2.0* | 3.0 | 2.5 | 2.0 | 2.5 | 2.5 | 2.0 | 2.0 | 1.5 | **2.3** |
| After Phase 2 step 1: tenancy (branch) | 3.0 | 2.5 | 3.0 | 2.5 | 2.5 | 2.5 | 2.5 | 2.0 | 2.0 | 2.0 | **2.5** |
| After Phase 2 step 2: guard, invitations, audit, logging (branch) | 3.0 | 3.0 | 3.0 | 2.5 | 2.5 | 2.5 | 2.5 | 2.5 | 2.0 | 2.0 | **2.6** |
| After Phase 3a: e2e in CI, CodeQL, Dependabot (branch) | 3.0 | 3.0 | 3.0 | 2.5 | 2.5 | 2.5 | 3.0 | 3.0 | 2.0 | 2.0 | **2.7** |

\*Phase 1 row: Security was held at 2 by the scoring cap while SEC-20 (no tenant isolation model) was open; the tenancy step closes it at the application layer. Every other High from the audit is now closed. On evidence alone Security would be about 3; it reaches that once the tenancy foundation (roadmap 2.8) lands.

## Phase 1 (identity hardening): done on branch

| Item | Result |
|---|---|
| SEC-03 sessions | httpOnly cookies: 15-min access, 30-day rotating refresh with replay detection. Server-side `Session` table checked on every request. `/auth/me`, `/refresh`, `/logout`, `/logout-all`. The SPA never sees a token, and the old token is wiped from browsers. |
| SEC-06/19 token handling | Cookie only (Bearer only in the opt-in rollout mode). HS256 pinned. `JWT_SECRET` ≥ 32 chars enforced at boot. CSRF `Origin` check. |
| SEC-07/08 throttling | Postgres-backed limits shared across instances: login per account and per IP, signup, refresh, email endpoints. Failed logins audited. Timing-safe unknown-email path. |
| SEC-18 account lifecycle | Forgot/reset password, change password (Settings tab now real), email verification with banner. 10+ char policy plus breach check. bcrypt 12 with upgrade on login. |
| SEC-05 instructors | Signup always creates a student. Apply-to-teach flow, admin review queue at `/admin`, `npm run admin:grant`. Featuring is admin-only. |
| SEC-11 headers | `vercel.json` migrated; CSP, HSTS, frame/referrer/permissions policies; `/api` rewrite makes the API same-origin |
| SEC-14 navigation | Role guards on `/student`, `/teacher`, `/admin`; post-login redirect stays in the user's area |
| SEC-10 deps | react-router 7.18; **0 advisories in both repos** |
| UX | Toasts moved off the account menu |

**Tests executed 2026-11-28 (clean `npm ci`):**
- **BE:** `tsc` ✅ · audit gate ✅ · **125/125** integration tests ✅ (22 at audit → 64 after Phase 0 → 125).
- **FE:** lint ✅ (0 errors, 8 warnings) · **47/47** unit tests ✅ · build ✅ · audit 0 ✅.
- **Browser e2e** through a production-like server applying `vercel.json`'s headers and rewrite: **18/18** ✅, with zero CSP violations. Covered: signup and apply, verify email, silent refresh, change password, logout revocation, admin approval, reset password, player under CSP, role redirects. Not committed yet (roadmap 9.4).

## ⚠️ Rollout checklist (deploy order matters)

This release changes how login works. Do these in order:

1. **Backend env vars** (Vercel backend project):
   - `JWT_SECRET`: **must be ≥ 32 characters** or the API won't start. Rotating it signs everyone out once.
   - `CLIENT_URL`: must include the frontend origin (used by CORS and the CSRF check).
   - `APP_URL`: the frontend URL, used in email links.
   - `RESEND_API_KEY` and `EMAIL_FROM`: without them, reset and verification emails return 503. Signup still works.
   - `LEGACY_BEARER_TOKEN=true`: **temporarily**, so the currently deployed frontend keeps working.
   - `DEMO_MODE=true`: only on the demo project, as before.
2. **Deploy the backend.** Four additive migrations run: `Session`, `RateLimitBucket`, `InstructorApplication`, and one nullable column.
3. **Deploy the frontend.** `vercel.json` now rewrites `/api` to the backend; confirm login works.
4. **Remove `LEGACY_BEARER_TOKEN`** from the backend and redeploy it.
5. **Create the first admin:** `npm run admin:grant -- you@example.com` against the production DB.
6. **Check client IPs.** The `/api` rewrite adds a proxy hop. After deploy, confirm `LoginHistory.ipAddress` shows real client IPs. If it shows Vercel addresses, set `TRUST_PROXY=2`.

## Phase 2, step 1: tenancy foundation (branch `feature/multi-tenancy`, not merged)

Stacked on `feature/enterprise-hardening`; open its PR after that one is merged.

- **Organisations and memberships:** many per user, with org roles (owner/admin/teacher/learner) separate from platform roles.
- **Tenant context:** `X-Org-Id` is verified against an active membership on every request. Org courses, curriculum, enrollments and progress are private to the org.
- **Screens:** org switcher; Members page for org owners and admins; Organizations page for platform admins.
- **Tests:** BE **160/160**, including a 34-case cross-tenant isolation matrix (mutation-checked). FE **55/55**. Tenancy e2e **14/14**. Phase 1 e2e re-run **18/18**.
- **Readiness:** **2.5** (was 2.3). Security 2.5, Architecture 3.0, Database 2.5, Product 2.0.
- **Step 2 (same branch, 2026-11-29):**
  - **Second isolation layer:** a Prisma tenant guard in the database client.
    - With the service-layer filters disabled, the isolation matrix still passes 34/34; with both layers disabled it fails.
    - Postgres RLS was evaluated and deferred: Neon's transaction pooler with Prisma would need a transaction on every query.
  - **Email invitations:** single-use, bound to the invited email, with an `/invite` page and pending list.
  - **Audit log (SEC-13):** append-only, with admin and org views.
  - **Structured JSON logs:** request IDs and redaction.
  - **Readiness:** `/api/ready` checks the database.
  - **Catalog:** shows which organisation you're in.
  - **Tests:** BE **200/200**, FE **55/55**. Invitation e2e **15/15**; tenancy e2e re-run **14/14**.
- **Next:** guardian links, cohorts and seat licences; Sentry (needs a DSN from you); OpenAPI + `/api/v1`.

## Open Critical / High issues

| ID | Issue | Severity |
|---|---|---|
| SEC-20 | Tenant isolation: two independent layers (service + DB-client guard) on `feature/multi-tenancy` | Closed on branch |
| BUG-09 | Settings: Profile now saves (name, bio, avatar link). Address, Payment, Bank and Notifications are hidden until there's a real implementation (`feature/settings-privacy`). | Closed on branch |
| BUG-11 | Course, section and lesson editing (merged, FE #14) and reordering (`feature/curriculum-reorder`) | Closed |
| SEC-13 | Audit log: done on `feature/multi-tenancy` | Closed on branch |
| SEC-17 | Privacy baseline: draft policy and terms, consent recorded at signup, data export, account deletion (anonymising), retention 90/365/30 days. **Remaining:** legal review of the texts, a privacy contact address, verifiable parental consent and guardian links for minors. | Medium (was High) |
| BUG-05/06 | Stale progress %; unpublishing locks enrolled learners out | Medium |
| Demo | Visitors share the demo accounts and can change their passwords (resets on the next deploy with `DEMO_MODE`) | Low (demo only) |
| Bundle | Main JS chunk 506 KB; needs route-level code splitting (5.3) | Medium |

## Product coverage by persona
Students ~50% · Teachers ~35% · Platform admins ~25% · Parents 0% · Institutions ~15% · Corporate clients ~10% (with `feature/multi-tenancy`)

## Next (needs approval)
**Phase 2, foundations:**
1. **Tenancy foundation first (2.8):** organisations, memberships, platform vs. org roles, tenant-scoped data access plus RLS, isolation tests.
2. Then: service layer for the remaining modules, OpenAPI + generated client, `/api/v1`, structured logging + Sentry, audit log, schema clean-up, course-editing UI, code splitting.

## Open decisions
- Payment provider (default: Razorpay) and video provider (default: Mux or Cloudflare Stream).
- Tenant routing: organisation switcher (recommended first) or subdomains.
- Email provider: Resend is wired in. Another provider needs one small adapter in `src/lib/mailer.ts`.

## Change log
| Date | Change | By |
|---|---|---|
| 2026-12-01 | `/coaching` pilot button opens WhatsApp (FE #26). On `feature/remotion-overview`: a 90-second overview film made with Remotion in `video/` (a separate project; real 2× screenshots of the demo centre, original audio made in code), replacing the screen-recorded walkthrough on `/coaching`, with a scene-by-scene text alternative. App code unchanged apart from the page copy and video paths. | Claude Code |
| 2026-12-01 | Coaching-centre pitch kit (office-hours memo, `docs/memos/coaching-centre-pitch-kit.md`), on `feature/coaching-pitch-kit` in both repos: `/coaching` landing page (true claims only, a "Not yet" list, configurable pilot CTA), a Learners view per course (who finished which lesson; new backend endpoint), a scripted 74-second walkthrough video and screenshots from the "Sharma Classes" demo centre. E2E 57 → 61. | Claude Code |
| 2026-11-30 | Privacy baseline (SEC-17). FE #17 merged: draft privacy and terms pages, consent at signup. BE #11 merged: consent recorded, profile, export, anonymising deletion, retention. `feature/settings-privacy`: real Profile tab, Privacy tab (download and delete), fake tabs hidden (BUG-09). E2E 45 → 57 (legal 5, privacy 7). | Claude Code |
| 2026-11-30 | Phase 3a on `feature/e2e-ci`: the scratch e2e scripts became a committed Playwright suite (`e2e/`, 45 tests, 45/45 locally, mutation-checked) that runs in CI in both repos. CodeQL, Dependabot, least-privilege tokens and `SECURITY.md` in both repos. Testing 2.5 → 3.0 and DevOps 2.5 → 3.0 (overall 2.6 → 2.7), counting only once the CI jobs run green on GitHub. Dev-only advisories (vitest/minimatch/picomatch) are left to Dependabot; the production-dependency audit is clean. | Claude Code |
| 2026-11-30 | Merged FE #14 (course editing). Reordering on `feature/curriculum-reorder`: transactional reorder endpoints (BE tests 201 → 208) and up/down controls (FE tests 71 → 74). Reorder e2e 8/8; editing e2e re-run 14/14. | Claude Code |
| 2026-11-30 | Merged BE #1, #2 and FE #10, #12, #13 to `main`. BUG-11 on `feature/course-editing`: edit course details, rename sections, edit lessons and mark them free; edits send only changed fields. FE tests 66 → 71; editing e2e 14/14. | Claude Code |
| 2026-11-28 | Phase 1 implemented on branch (BE 6 commits, FE 3 + docs). Tests: BE 64 → 125, FE 45 → 47; e2e 18/18 via prod-like headers and rewrite. | Claude Code |
| 2026-11-28 | Phase 0 implemented on branch: 9 roadmap items plus 1 pre-existing enroll bug. Tests: BE 22 → 64, FE 0 → 45, e2e 15/15. | Claude Code |
| 2026-11-28 | Read-only enterprise assessment; audit docs, roadmap and readiness scores added; CLAUDE.md adopted. No application code changed. | Claude Code |
