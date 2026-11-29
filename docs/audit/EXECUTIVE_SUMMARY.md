# Executive Summary — Ed-Tech Platform Audit

**Audit date:** 2026-11-28
**Scope:** `Ed-Tech-Platform-backend` @ `4e28df2` and `Ed-Tech-Platform-frontend` @ `032de1e` (both on `main`-equivalent history)
**Method:** I read every source file, the full Prisma schema and all migrations, ran both builds, the linter and `npm audit`, and ran the backend integration suite against a throwaway PostgreSQL 16. I then confirmed suspected defects with a probe script against the real Express app and with a headless browser against the built frontend. No application code was changed.

Findings are labelled **Verified** (reproduced or read directly in code) or **Potential** (risk inferred from design, not exploited).

---

## 1. What the platform is today

A **Phase 1 "core learning loop" MVP**, deployed as a public demo on Vercel (frontend + serverless Express API) with Neon PostgreSQL.

| Works end-to-end (verified) | Exists only as UI mock-ups or schema |
|---|---|
| Sign up / log in (student or instructor) | Payments, subscriptions, refunds |
| Public course catalog with search, level filter, pagination | Quizzes, assignments, grading, certificates |
| Course detail with curriculum | Notifications, email, messaging |
| Instructors create a course, add sections and lessons (URL-based), publish | File / video upload and media management |
| Free enrollment | Admin panel, user management, moderation |
| Course player (YouTube / direct video), mark lesson complete, progress % | Analytics and reporting |
| Student and instructor dashboards with real data | Profile, address, password, notification and bank settings (UI only, no API) |
| 22 backend integration tests on CI against real Postgres | Parent dashboard, schedule, calendar, grades, messages |

The codebase is **small and readable**: about 1.3k lines of backend TypeScript and 9.9k lines of frontend TS/TSX. Of the frontend, 3.3k lines are shadcn/ui primitives and about 2.3k are unreachable mock screens. Recent work (June–Oct 2026) is good quality: Zod validation, ownership checks on every mutation, draft visibility rules, idempotent progress tracking, and a real integration test suite. **The architecture does not need replacing.** It needs hardening, then incremental growth.

## 2. Headline risks

| # | Finding | Severity | Status |
|---|---|---|---|
| 1 | **Stored XSS leading to account takeover.** Any self-registered instructor can save a lesson URL such as `javascript:…//youtube.com`. The course player puts it straight into an `<iframe src>`, and it runs in the app's origin. There it can read the student's JWT from `localStorage`. | **Critical** | **Verified in a browser** |
| 2 | **Paid lesson content is public.** `GET /api/courses/:id` returns every lesson's `content` URL to anonymous users, whatever `price` or `isFree` says. The paywall exists only in the UI. | **High** (Critical before payments launch) | Verified |
| 3 | **Banned or deactivated users keep full access.** `isBanned` and `isActive` are never checked at login or on each request. | High | Verified |
| 4 | **Vulnerable dependencies.** Backend: 8 production advisories (1 critical: `proxy-addr`; high: `express`/`body-parser`, `jws`, `path-to-regexp`, `zod`). Frontend: 8 (6 high). The CI audit gate only fails on *critical*, and the backend has no audit gate at all. | High | Verified |
| 5 | **Session model.** A 24h JWT sits in `localStorage`, with no refresh, no revocation, no server logout, and no 401 handling. The UI has no logout button (only on `/unauthorized`). | High | Verified |
| 6 | **Anyone can become an instructor**, publish publicly with no review, and mark their own course `featured`. | High | Verified |
| 7 | **Production deploy runs the demo seed.** Every deploy wipes enrollments and progress on demo courses, and the public demo-instructor login lets anyone deface them. | High (blocks production use) | Verified |
| 8 | **Bad input causes HTTP 500** (`?page=abc`, `?level=FOO`, `/courses/abc`). `limit` has no upper bound (`?limit=100000` is accepted). | Medium | Verified |
| 9 | **Curriculum order is random.** Every section is saved with `order: 0`, and the API never sorts. | High (UX/data) | Verified |
| 10 | **No observability.** No structured logs, request IDs, error tracking, audit trail, or DB-aware health check. Backups and DR rely on the provider and are not documented. | High | Verified |

## 3. Enterprise readiness

**Overall: 1.8 / 5 (unweighted mean of 10 dimensions). "Solid B2C MVP, not yet production-grade, and not yet multi-tenant."** See `docs/ENTERPRISE_READINESS.md` for the method and confidence levels.

| Architecture | Security | Backend | Frontend | Database | UX | Testing | DevOps | Scalability | Product completeness |
|---|---|---|---|---|---|---|---|---|---|
| 2.0 | **1.0** | 2.5 | 2.0 | 2.0 | 2.0 | 2.0 | 1.5 | 2.0 | **1.0** |

By persona: students ~40%, teachers ~35%, platform admins ~5%, **parents, institutions and corporate clients 0%** (`FEATURE_MATRIX.md` §4).

Strongest areas: code clarity, backend input validation on writes, ownership-based authorization, and backend integration tests.
Weakest areas: security operations, observability, DR, frontend testing, compliance evidence, and feature completeness outside the core loop.

**The platform cannot today claim SOC 2, ISO 27001, GDPR or India DPDP compliance.** There are no access reviews, audit logs, retention rules, data-subject rights, incident process, or documented backups.

## 4. Recommended path (summary)

| Phase | Timebox | Outcome |
|---|---|---|
| **0 — Stop the bleed** | ~1 week | Fix the XSS (backend URL allowlist, frontend protocol check, iframe sandbox, CSP). Gate lesson content behind enrollment or `isFree`. Enforce bans. Patch dependencies. Validate query params. Add logout and 401 handling. Fix ordering. |
| **1 — Harden identity** | 2–3 weeks | Move to an httpOnly-cookie session with refresh rotation (same-site via a Vercel rewrite). Add an auth-specific rate limit backed by a shared store, failed-login audit, email verification, password reset, an instructor approval workflow, and seed only outside production. |
| **2 — Foundations** | 6–8 weeks | **Tenancy foundation** (organisations, memberships, platform vs. organisation permissions, enforced isolation with tests), service layer, shared API contract (OpenAPI from Zod) with a generated client, `/api/v1`, structured logs plus Sentry, schema clean-up (indexes, single status field), course/lesson edit UI, real settings/profile API. |
| **3 — Quality & operations** | parallel, 4–6 weeks | Frontend unit and Playwright e2e tests, coverage gates, Dependabot, staging environment, backup/restore drill, runbooks. |
| **4 — Enterprise features** | quarter+ | Payments (Razorpay, since prices are in INR), secure video delivery, assessments, certificates, notifications, admin console, analytics, organisation admin and seat licences, guardian accounts with consent, SSO/SCIM. |

**What I recommend not doing:** a rewrite, microservices, or a framework migration. A **modular monolith** on the current Express + Prisma + Postgres stack will comfortably serve several orders of magnitude more users than today. See `RECOMMENDED_ARCHITECTURE.md`.

## 5. Document index

| Document | Purpose |
|---|---|
| `/PROJECT_STATUS.md` (each repo) | Current status, open findings and next steps |
| `docs/audit/TECH_STACK.md` | Discovered stack with evidence, plus the inspection-coverage inventory |
| `docs/audit/FEATURE_MATRIX.md` | 66 features classified (verified / improve / partial / UI-only / BE-only / broken / none), workflow traces, persona completeness |
| `docs/audit/ARCHITECTURE_AUDIT.md` | Architecture review, FE↔BE integration, tenant-isolation readiness |
| `docs/audit/SECURITY_AUDIT.md` | Findings register; OWASP Top 10, OWASP API Top 10, ISO 27001 / SOC 2 / privacy gap analysis |
| `docs/audit/TECHNICAL_DEBT.md` | Debt inventory with interest and principal |
| `docs/ENTERPRISE_READINESS.md` | Ten scored dimensions with methodology and confidence |
| `docs/ENTERPRISE_ROADMAP.md` | Prioritised roadmap in 10 tracks, with dependencies, complexity and sequence |
| `docs/audit/CURRENT_PLATFORM_AUDIT.md` | Discovery notes and the A–F progress report with priorities |
| `docs/audit/RECOMMENDED_ARCHITECTURE.md` | Target modular-monolith architecture, including the multi-tenancy design |

> **Scope update (CLAUDE.md, 2026-11-28):** the product serves individual learners, institutions, teachers, parents and corporate training customers. So **multi-tenancy with strict isolation is required**, and **minors' data is in scope**. The roadmap and target architecture reflect this. The tenancy model is designed in Phase 2, *before* the service layer is extracted, so every module is tenant-aware from the start.

> **Next step:** review and approve, or re-prioritise, Phase 0 in `docs/ENTERPRISE_ROADMAP.md`. No implementation will start until you approve.
