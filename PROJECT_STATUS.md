# Project Status

**Last updated:** 2026-11-28 (after Phase 0) · **Branch:** `claude/modest-galileo-v95hgu` in both repos, **not yet merged or deployed**
**Stage:** B2C learning-loop MVP, deployed as a public demo (Vercel + Neon). **Not production-ready; not multi-tenant.**
**Standards:** `CLAUDE.md` (both repos). **Full assessment:** `docs/audit/`, `docs/ENTERPRISE_READINESS.md`, `docs/ENTERPRISE_ROADMAP.md`.

## Readiness scores (0–5, evidence-based)

| | Architecture | Security | Backend | Frontend | Database | UX | Testing | DevOps | Scalability | Product | **Overall** |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Audit baseline | 2.0 | 1.0 | 2.5 | 2.0 | 2.0 | 2.0 | 2.0 | 1.5 | 2.0 | 1.0 | **1.8** |
| After Phase 0 (branch) | 2.0 | 2.0 | 2.5 | 2.5 | 2.0 | 2.0 | 2.5 | 2.0 | 2.0 | 1.0 | **2.1** |

Why each changed:
- **Security (1 → 2):** the verified Critical (SEC-01) is fixed. High items remain open (SEC-03, SEC-05, SEC-07, SEC-20), which caps it at 2.
- **Frontend (2 → 2.5):** safe player, logout and session handling, first tests.
- **Testing (2 → 2.5):** 64 BE and 45 FE tests; no committed e2e suite yet.
- **DevOps (1.5 → 2):** seed no longer destructive by default; audit gates at `high`; FE tests in CI.

These scores apply once the branch is merged and deployed.

## Phase 0: done on branch (needs review)

| Fix | Result |
|---|---|
| SEC-01 stored XSS | BE accepts https media URLs only. FE rebuilds embed URLs and sandboxes the iframe. **Original exploit no longer runs** (re-tested in a browser). |
| SEC-02 premium content exposure | Lesson content withheld unless enrolled, owner/admin, or the lesson is free |
| SEC-04 bans not enforced | Login 403; existing tokens rejected |
| SEC-10 vulnerable deps | BE 8 → 0 advisories. FE 8 → 2 moderate (react-router v7 needed). CI gates at `high`. |
| SEC-12 destructive seed on deploy | Runs on Vercel only when `DEMO_MODE=true` |
| BUG-01 curriculum order | Sorted by `order`, then creation order; editor appends |
| BUG-02 document lessons | Rendered by type (video / audio / document link) |
| BUG-03/04 logout and expired sessions | Account menu with Log out; expired or rejected sessions return to login |
| BUG-07/08 bad input → 500 | 400 / 409 / 413 as appropriate; page size ≤ 50 |
| Enroll → player bounce (pre-existing, found in e2e) | Fixed |

**Tests executed 2026-11-28 (clean `npm ci`):**
- BE: `tsc` ✅, `npm audit --audit-level=high` ✅, **64/64** integration tests ✅ (real Postgres 16).
- FE: lint ✅ (0 errors, 9 pre-existing warnings), **45/45** unit tests ✅, build ✅, audit gate ✅.
- Browser e2e against a local stack: **15/15** ✅.

## Actions needed from you
1. **Review and merge** the Phase 0 commits on `claude/modest-galileo-v95hgu` (backend and frontend).
2. **Before deploying the backend:** if the public demo should keep resetting its demo data on deploy, set `DEMO_MODE=true` on that Vercel project. Never set it on a database with real users.
3. **Deploy the backend first, then the frontend soon after.** The current live frontend works against the new backend: it requests 12 courses per page (under the 50 cap), and enrolled students still receive content. One edge case: a student whose enrollment status isn't `ACTIVE`/`COMPLETED` gets `content: null`, which the old player doesn't handle. No code path creates such enrollments today.
4. **Optional:** run `npm run report:unsafe-media` against production (read-only) and decide whether to clean up any flagged rows.

## Open Critical / High issues

| ID | Issue | Severity |
|---|---|---|
| SEC-03 | JWT in `localStorage`; no refresh, revocation or server logout | High |
| SEC-05 | Anyone can self-register as instructor and self-feature courses | High |
| SEC-07 | In-memory global rate limit only; no auth throttling; failed logins not recorded | High |
| SEC-11 | No CSP / security headers on the SPA (needs `vercel.json` migration) | Medium → do in Phase 1 |
| SEC-20 | No tenant isolation model; B2B scope requires one | High |
| BUG-09 | Settings (profile, address, password, payment, bank, notifications) is UI-only | High |
| BUG-11 | No edit UI for course, section or lesson (API exists) | High |
| BUG-05/06 | Stale progress %; unpublishing locks enrolled learners out | Medium |

## Product coverage by persona
Students ~40% · Teachers ~35% · Platform admins ~5% · Parents 0% · Institutions 0% · Corporate clients 0%

## Next (needs approval)
**Phase 1, identity hardening (2–3 weeks):**
- same-site API routing and httpOnly cookie sessions with refresh rotation (SEC-03)
- auth rate limiting with a shared store, plus failed-login auditing (SEC-07)
- password reset and email verification
- instructor approval workflow and admin-only `featured` (SEC-05)
- `vercel.json` migration plus CSP (SEC-11)
- react-router v7
- role-aware post-login redirect (SEC-14)

Then **Phase 2**: tenancy foundation first.

## Open decisions
- Payment provider (default: Razorpay) and video provider (default: Mux or Cloudflare Stream).
- Tenant routing: organisation switcher (recommended first) or subdomains.

## Change log
| Date | Change | By |
|---|---|---|
| 2026-11-28 | Phase 0 implemented on branch: 9 roadmap items plus 1 pre-existing enroll bug. Tests: BE 22 → 64, FE 0 → 45, e2e 15/15. | Claude Code |
| 2026-11-28 | Read-only enterprise assessment; audit docs, roadmap and readiness scores added; CLAUDE.md adopted. No application code changed. | Claude Code |
