# Project Status

**Last updated:** 2026-11-28 · **Assessed commits:** backend `4e28df2`, frontend `032de1e`
**Stage:** B2C learning-loop MVP, deployed as a public demo (Vercel + Neon). **Not production-ready; not multi-tenant.**
**Standards:** `CLAUDE.md` (both repos). **Full assessment:** `docs/audit/` and `docs/ENTERPRISE_READINESS.md`.

## Readiness scores (0–5, evidence-based)

| Architecture | Security | Backend | Frontend | Database | UX | Testing | DevOps | Scalability | Product completeness | **Overall** |
|---|---|---|---|---|---|---|---|---|---|---|
| 2.0 | 1.0 | 2.5 | 2.0 | 2.0 | 2.0 | 2.0 | 1.5 | 2.0 | 1.0 | **1.8** |

## What works today (verified)
- Sign up and log in (student or instructor), public catalog with search, filter and pagination, course detail.
- Instructors: create a course, add or delete sections and lessons (URL-based), publish.
- Students: free enrollment, video player, mark lessons complete, progress %, dashboards.
- Backend CI: type-check plus 22 integration tests on real Postgres (22/22 passing on 2026-11-28).

## Open Critical / High issues

| ID | Issue | Severity |
|---|---|---|
| SEC-01 | Stored XSS via lesson URL leads to session-token theft (verified in browser) | **Critical** |
| SEC-02 | Premium lesson URLs returned to anonymous users | High |
| SEC-03 | JWT in `localStorage`; no refresh, revocation or server logout | High |
| SEC-04 | Banned or inactive users can still log in and use tokens | High |
| SEC-05 | Anyone can self-register as instructor and self-feature courses | High |
| SEC-10 | 16 production dependency advisories (1 critical) | High |
| SEC-12 | Demo seed runs on every production deploy (deletes demo-course enrollments and progress) | High |
| SEC-20 | No tenant isolation model; B2B scope requires one | High |
| BUG-01 | Curriculum order undefined (sections saved with `order: 0`, no sort) | High |
| BUG-02 | Document lessons rendered as video | High |
| BUG-03/04 | No logout control; expired sessions leave users stuck | High |
| BUG-08 | Bad query/path params return 500; unbounded page size | High |
| BUG-09 | Settings (profile, address, password, payment, bank, notifications) is UI-only | High |
| BUG-11 | No edit UI for course, section or lesson (API exists) | High |

## Product coverage by persona
Students ~40% · Teachers ~35% · Platform admins ~5% · Parents 0% · Institutions 0% · Corporate clients 0%

## Next steps (awaiting approval)
1. **Phase 0, stop the bleed (~1 week):** SEC-01, SEC-02, SEC-04, SEC-10, SEC-12, BUG-01/02/03/04/08. See `docs/ENTERPRISE_ROADMAP.md` §1.
2. **Phase 1, identity hardening (2–3 weeks):** cookie sessions, auth rate limits, reset/verify, instructor approval.
3. **Phase 2, foundations:** **tenancy foundation first (2.8)**, then service layer, OpenAPI, `/api/v1`, observability, schema clean-up.

## Open decisions
- Public demo alongside production? (If so, a separate database.)
- Payment provider (default: Razorpay) and video provider (default: Mux or Cloudflare Stream).
- Tenant routing: organisation switcher (recommended first) or subdomains.

## Change log
| Date | Change | By |
|---|---|---|
| 2026-11-28 | Read-only enterprise assessment; audit docs, roadmap and readiness scores added; CLAUDE.md adopted. No application code changed. | Claude Code |
