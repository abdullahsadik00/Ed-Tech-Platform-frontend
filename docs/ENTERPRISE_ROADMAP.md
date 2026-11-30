# Enterprise Product Roadmap

Audit date 2026-11-28 · backend `4e28df2` · frontend `032de1e`

**Principles:** incremental change on the existing stack, with no rewrite and no microservices. Security before features. Every change ships with tests. Backend changes that the frontend depends on land first and stay backwards-compatible.

**Complexity:** S ≤ 1 day · M ≤ 1 week · L ≤ 3 weeks · XL > 3 weeks (for one experienced full-stack engineer).

---

## Implementation sequence at a glance

```mermaid
gantt
  dateFormat  YYYY-MM-DD
  title Suggested sequence (1–2 engineers)
  section Phase 0 · Stop the bleed
  XSS fix + CSP + content gating         :p0a, 2026-12-01, 4d
  Bans, deps, param validation, errors   :p0b, after p0a, 3d
  Ordering, logout, 401 handling          :p0c, 2026-12-01, 3d
  section Phase 1 · Identity hardening
  Same-site API + cookie sessions        :p1a, after p0b, 8d
  Auth rate limit, audit, reset, verify  :p1b, after p1a, 7d
  Instructor approval, seed split        :p1c, after p0b, 5d
  section Phase 2 · Foundations
  Tenancy foundation (orgs, memberships) :p2t, after p1b, 15d
  Service layer + OpenAPI + v1           :p2a, after p2t, 15d
  Observability (pino, Sentry, health)   :p2b, after p0b, 5d
  Schema clean-up + indexes              :p2c, after p2a, 5d
  Authoring edit/reorder, docs lessons   :p2d, after p0c, 8d
  section Phase 3 · Quality & ops
  FE tests + Playwright e2e              :p3a, after p0c, 15d
  Staging, DR drill, Dependabot          :p3b, after p1c, 8d
  section Phase 4 · Enterprise features
  Admin console + audit log UI           :p4a, after p2a, 15d
  Payments (Razorpay) + secure video     :p4b, after p4a, 25d
  Email + notifications                  :p4c, after p2a, 10d
  Assessments + certificates             :p4d, after p4b, 25d
```

---

## 1. Critical bug fixes (Phase 0, week 1)

| # | Item | Why | What changes | Benefit | Depends on | Cx | Seq |
|---|---|---|---|---|---|---|---|
| 1.1 | **SEC-01 stored XSS** | Verified account takeover | BE: `https:`-only URL validation with a per-type host allowlist for `content`, `thumbnail`, `previewVideo`. FE: `new URL()` parsing, exact hostname match, build embed URL from ID, `sandbox` on iframe. Data migration to quarantine non-https rows. | Closes the only critical issue | — | S | 1 |
| 1.2 | **SEC-02 content gating** | Paywall and content protection | Public course DTO omits `content` / `downloadUrl` / `transcript` unless the lesson is `isFree` or the caller is enrolled, owner or admin. Player fetches content via the authenticated endpoint. | Safe precondition for payments | — | M | 2 |
| 1.3 | **SEC-04 enforce bans** | Moderation must work | Check `isActive && !isBanned` at login and in `authenticate` | Abuse response possible | — | S | 3 |
| 1.4 | **SEC-10 patch dependencies** | Known CVEs | `npm audit fix` (in-range), CI gate `--audit-level=high` in both repos | Removes known exploit paths | — | S | 4 |
| 1.5 | **BUG-08 / SEC-09 param validation** | 500s and DoS amplification | Zod `validate()` middleware for params and query; `limit ≤ 50`; map Prisma P2002 → 409, P2025 → 404, 413 → 413 | Fewer 5xx; predictable API | — | S | 5 |
| 1.6 | **BUG-01 curriculum ordering** | Lessons shuffled | BE `orderBy: { order: 'asc' }, then id` on sections and lessons. FE sends `order = sections.length`. One-off backfill of `order` by `id`. | Correct curriculum | — | S | 6 |
| 1.7 | **BUG-03 / BUG-04 logout + 401 handling** | Users get stuck | Logout in header/avatar menu. `api.ts` clears auth and redirects to `/login` on 401. QueryClient `retry` skips 4xx. | Recoverable sessions | — | S | 7 |
| 1.8 | **SEC-12 seed outside prod** | Data loss on deploy | `vercel-build` = `migrate deploy && tsc`; seed only when `DEMO_MODE=true`; separate demo DB/branch | Prod data safe | Env setup | S | 8 |
| 1.9 | **BUG-02 document lessons** | Broken lesson type | Player renders by `type` (VIDEO → player, DOCUMENT → link/PDF viewer), or hide the Document option until supported | No broken lessons | 1.1 | S | 9 |

**Exit criteria:** no Critical findings; no high-severity audit advisories; the probe from this audit returns 4xx (not 500) for bad input; new tests for each fix.

### Phase 0 status: implemented 2026-11-28 (branch `feature/enterprise-hardening`, awaiting review)

| Item | Status | Commits | Evidence |
|---|---|---|---|
| 1.1 SEC-01 XSS | ✅ Done (CSP deferred, see below) | BE `5280b92`, FE `e92ee54` | BE rejects non-https media URLs (tests). FE resolver rebuilds embed URLs; iframe sandboxed. Original exploit re-run in a browser: **not executed**. |
| 1.2 SEC-02 content gating | ✅ Done | BE `5280b92`, FE `a2d95e3` | Anonymous/unenrolled users get `content: null, locked: true`; enrolled, owner and free lessons get content (tests + e2e) |
| 1.3 SEC-04 bans | ✅ Done | BE `ec110d6` | Login 403; existing tokens 401 (tests) |
| 1.4 SEC-10 dependencies | ✅ Done (2 moderate FE remain) | BE `9adecfa`, FE `19f2e07` | BE 8 → 0 advisories; FE 8 → 2 moderate (react-router, fix only in v7). CI gates at `high` in both repos. Zod 4 adopted, with a fix for its `.partial()` default behaviour. |
| 1.5 BUG-08 / SEC-09 validation | ✅ Done | BE `ef53aad` | Bad ids/filters 400, `limit ≤ 50`, malformed JSON 400, oversize 413, race 409 (tests) |
| 1.6 BUG-01 ordering | ✅ Done | BE `5280b92`, FE `e92ee54` | API sorts by `order, id`; editor appends sections. No data backfill needed. |
| 1.7 BUG-03/04 logout + 401 | ✅ Done | FE `a05c5dc` | Account menu with Log out; expired or rejected sessions redirect to login (unit tests + e2e) |
| 1.8 SEC-12 seed in prod | ✅ Done (**action needed**) | BE `e818c71` | On Vercel the seed runs only with `DEMO_MODE=true`. **Set it on the public demo project** if it should keep resetting. |
| 1.9 BUG-02 document lessons | ✅ Done | FE `e92ee54` | DOCUMENT/PRESENTATION/INTERACTIVE open as links; AUDIO uses `<audio>` (tests + e2e) |
| Extra: enroll → player bounce | ✅ Fixed (pre-existing bug found in e2e) | FE `a2d95e3` | Reproduced on the pre-Phase-0 build; fixed and re-verified |

**Tests:** BE 22 → 64 integration tests. FE 0 → 45 unit tests. Plus a 15-check browser e2e run (not committed; a Playwright suite is roadmap 9.4).

**Carried into Phase 1:**
- **CSP / security headers (3.5).** FE `vercel.json` uses the legacy `routes` syntax, which can't be combined with `headers`, so this needs the TD-12 migration to `rewrites` first. Kept out of Phase 0 to avoid an unreviewed hosting-config change.
- **Clean-up of pre-existing unsafe rows.** `npm run report:unsafe-media` lists them (read-only). Deleting or rewriting them needs explicit approval. The FE already refuses to render them.
- **react-router v7 upgrade** (clears the last 2 moderate advisories).
- **Found during e2e:** login honours a remembered `from` path even when it belongs to another role (a student lands on `/teacher`; API still enforces, SEC-14). Toasts in the top-right overlap the new account menu for a few seconds.

### Phase 1 status: implemented 2026-11-28 (branch `feature/enterprise-hardening`, awaiting review)

| Item | Status | Commits (BE / FE) | Evidence |
|---|---|---|---|
| 2.6 Same-site API routing | ✅ | FE `936fc97` | `vercel.json` `/api` rewrite; Vite dev/preview proxy |
| 3.1 Cookie sessions + refresh rotation | ✅ | BE `e8aece1` / FE `2a5b0e3` | 21 session tests; e2e: silent refresh, logout revocation, no JS-readable token |
| 3.2 Auth rate limits (shared store) + failed-login audit | ✅ | BE `e661ba8` | 8 tests (per account, per IP, signup, refresh, audit rows) |
| 3.3 Reset / verify / change password | ✅ (needs `RESEND_API_KEY` in prod) | BE `00fa193` / FE `2a5b0e3`, `95fa708` | 16 tests; e2e verify, reset and change flows |
| 3.4 Instructor approval + admin-only featuring | ✅ | BE `77a5303`, `19603a9` / FE `2a5b0e3` | 16 tests; e2e apply → admin approve → instructor |
| 3.5 SPA security headers + CSP | ✅ | FE `936fc97` | e2e with the exact headers: 0 CSP violations |
| 3.7 Enumeration, token transport, JWT hardening | ✅ | BE `e8aece1`, `e661ba8` | tests for body/raw tokens, `alg: none`, secret length |
| react-router v7 | ✅ | FE `2a5b0e3` | FE audit: 0 advisories |
| SEC-14 role-aware redirects and guards | ✅ | FE `2a5b0e3` | 10 unit tests; e2e |

**Rollout:** see the checklist in `PROJECT_STATUS.md` (env vars, deploy order, `LEGACY_BEARER_TOKEN` window, first admin).

**Deliberately left for later:**
- **Signup enumeration** ("Email already registered") is kept for UX and mitigated by the signup rate limit.
- **Email verification isn't required** to apply as an instructor; admins see the verified flag when reviewing.
- **Admin review audit trail** is limited to reviewer and time on the application. A full audit log is 3.6 (Phase 2).
- **Bundle size** is 506 KB and needs code splitting (5.3).

### Phase 3a status: committed e2e + CI + supply chain, 2026-11-30 (branch `feature/e2e-ci` in both repos, awaiting review)

| Item | Status | Evidence |
|---|---|---|
| 9.4 End-to-end tests | ✅ | FE `e2e/`: 45 Playwright tests in 4 specs (identity, tenancy, invitations, course editor). They run against the production build with `vercel.json`'s headers and rewrite, a real backend and Postgres. 45/45 locally. A mutation (editor sending all fields) was caught. |
| E2E in CI, both directions | ✅ (pending first GitHub run) | FE `ci.yml` `e2e` job (backend `main`); BE `ci.yml` `e2e` job (frontend `main`'s suite against the PR's backend) |
| 3.10 Supply chain | ◐ | Dependabot (npm + actions, weekly, grouped), CodeQL `security-extended` in both repos, least-privilege `GITHUB_TOKEN`, `SECURITY.md`. **Not done:** SHA-pinning third-party actions, because this session's GitHub access can't read other repositories to verify SHAs. Secret scanning, push protection and private vulnerability reporting are repository settings for the owner. |
| 8.x Staging, DR drill | ⏳ | Needs Vercel/Neon account changes |

### Phase 2 status: item 2.8 tenancy foundation implemented 2026-11-29 (branch `feature/multi-tenancy`, awaiting review)

| Part | Status | Evidence |
|---|---|---|
| Organization + Membership, org roles separate from platform roles | ✅ | BE `9c49708` (additive migration; `RESTRICT` so deleting an org can never publish its courses) |
| Tenant context verified on the server (`X-Org-Id` → active membership; 401/404 parity; no implicit platform-admin access) | ✅ | BE `9c49708`; isolation tests |
| Tenant-scoped courses, curriculum, enrollment, progress; `organizationId` never from the client | ✅ | BE `9c49708`; 34-case matrix; mutation-checked |
| Org management (admin-created orgs, owner/admin member management, last-owner protection) | ✅ | BE `7095f89` |
| Frontend switcher, per-user org selection, cache reset on switch, effective-role navigation, members and organizations pages | ✅ | FE `55f81a7`; e2e 14/14 |
| Second isolation layer | ✅ | BE `dee760b`: Prisma tenant guard (AsyncLocalStorage context) scoping Course, Enrollment, Section, SubSection and both progress tables. Mutation-checked: the guard alone passes the 34-case matrix. Postgres RLS evaluated and deferred, because the transaction pooler would need a per-query transaction under Prisma. |
| Email invitations | ✅ | BE `ff955a2`, FE `e602283`; e2e 15/15 |
| Audit log (3.6 / SEC-13) | ✅ | BE `772039e`; append-only (trigger), admin and org views |
| Structured logs + readiness (8.1 / 4.8) | ✅ | BE `d84e5ff`, `549b646`; pino JSON, request ids, redaction, `/api/ready` |
| Guardian links (10.12), cohorts and seat licences (10.10), SSO (10.11), Sentry (8.1, needs a DSN) | ⏳ later | Built on this foundation |

**Found and fixed during e2e:**
- Switching org could land on `/unauthorized`. Guards now send users to their own area.
- The global rate limiter replied in plain text instead of the JSON envelope.

**UX follow-up (done):** the catalog now shows which organisation's courses it lists, and its header reflects the signed-in state.

## 2. Architecture improvements

| # | Item | Why | What changes | Benefit | Depends on | Cx | Seq |
|---|---|---|---|---|---|---|---|
| 2.1 | **Service layer, one module at a time** | Reuse (webhooks, admin), transactions, testability | `src/modules/<domain>/{routes,controller,service,schemas,dto}.ts`. Controllers become thin. Services own authorization, tenant scoping and `$transaction`. Start with enrollment and progress. | Payments can reuse `enroll()`; fewer missed checks | Phase 0, 2.8 (tenant context type) | L | Phase 2 |
| 2.2 | **Explicit read DTOs** | Stop over-exposure by default | `toPublicCourse()`, `toLearnerLesson()`, etc. Never return raw Prisma rows. | Prevents future SEC-02-class bugs | 2.1 | M | with 2.1 |
| 2.3 | **Central policy helpers** | Scattered authZ | `can(user, 'course:update', course)`. Replace the three ownership helpers. | Auditable permissions | 2.1 | M | with 2.1 |
| 2.4 | **Contract-first API** | Type drift | Zod → OpenAPI 3.1 (`zod-to-openapi`) served at `/api/v1/openapi.json`. FE generates types and client in CI. | No hand-copied types | 2.1 | M | Phase 2 |
| 2.5 | **`/api/v1` versioning** | Safe evolution | Mount routers at `/api/v1`; keep `/api` as a deprecated alias for one release | Non-breaking changes | — | S | Phase 2 |
| 2.6 | **Same-site API routing** | Required for cookie auth | FE `vercel.json` rewrite `/api/:path* → backend`, or custom domains `app.` and `api.` | First-party cookies; simpler CORS | — | S | Phase 1, before 3.1 |
| 2.8 | **Tenancy foundation** (CLAUDE.md §3) | Institutions, parents and corporate customers are in scope | `Organization` + `Membership` (many per user) + organisation roles. Split platform roles from organisation roles. Tenant context resolved and **verified on the server** (never trusted from the client). Tenant-scoped data access through one repository helper. Postgres RLS as a second layer. Cross-tenant isolation test suite. See RECOMMENDED_ARCHITECTURE.md §5a. | B2B sales possible; no cross-tenant leaks by construction | Phase 1 (session rework); before 2.1 completes | L | Phase 2, first |
| 2.7 | **Background jobs** | Email, webhooks, recompute | Postgres-backed queue (`pg-boss`) or Vercel-friendly QStash. Start with email only. | Reliable async work | 2.1 | M | Phase 4 |

## 3. Security improvements

| # | Item | Why | What changes | Benefit | Depends on | Cx | Seq |
|---|---|---|---|---|---|---|---|
| 3.1 | **Cookie sessions with refresh rotation** (SEC-03) | XSS blast radius; revocation | `Session` table; 15-min access JWT; rotating refresh in httpOnly, Secure, SameSite=Lax cookie; `/auth/refresh`, `/auth/logout(-all)`; `tokenVersion` | Revocable sessions; token never exposed to JS | 2.6 | M | Phase 1 |
| 3.2 | **Auth rate limiting + lockout** (SEC-07) | Credential stuffing | Shared store limiter on `/auth/*` per IP and per email; record failures; Turnstile after N failures | Resistant to brute force | Upstash or Postgres | S | Phase 1 |
| 3.3 | **Password reset, email verification, change password** (SEC-18) | Account recovery | Hashed single-use tokens with expiry; email provider (Resend/Postmark/SES); minimum length 10 plus breached-password check | Fewer support tickets; trust | Email (10.3) | M | Phase 1 |
| 3.4 | **Instructor approval & privileged fields** (SEC-05) | Abuse | Signup always STUDENT; `InstructorApplication`; `featured` admin-only; `REVIEW` status for first publish | Catalog integrity | Admin API | M | Phase 1 |
| 3.5 | **SPA security headers + CSP** (SEC-11) | Defence in depth | `vercel.json` `headers`; CSP report-only, then enforce | Blocks injected scripts | 1.1 | S | Phase 0/1 |
| 3.6 | **Audit log** (SEC-13) | Forensics, SOC 2 | `AuditLog` table written by services for auth, role, publish, delete, enroll and payment events | Compliance evidence | 2.1 | M | Phase 2 |
| 3.7 | **Enumeration fixes** (SEC-08), token transport (SEC-06), JWT hardening (SEC-19) | Hygiene | Generic responses, dummy compare, Bearer/cookie only, `algorithms: ['HS256']`, secret length check | Smaller attack surface | — | S | Phase 1 |
| 3.8 ◐ | **Privacy baseline** (SEC-17). Done 2026-11-30: draft policy and terms, consent recorded, export, anonymising deletion, retention, fake payment/bank tabs hidden. Open: legal review, privacy contact, verifiable parental consent. | DPDP / GDPR | Privacy policy and terms; consent at signup; data export and account deletion endpoints; LoginHistory retention (e.g. 90 days); remove bank/card UI until there's a compliant provider flow | Legal readiness | TD-06 | M | Phase 2 |
| 3.9 | **Admin MFA (TOTP)** | Privileged accounts | `otplib`; enforce for ADMIN/MODERATOR | Stops admin takeover | 3.1 | M | Phase 4 |
| 3.10 | **Supply chain** | A08 | Dependabot, SHA-pinned actions, secret scanning and push protection, CodeQL | Continuous assurance | — | S | Phase 3 |

## 4. Backend improvements

| # | Item | Why | What changes | Benefit | Depends on | Cx |
|---|---|---|---|---|---|---|
| 4.1 | Correct progress semantics (BUG-05) | Certificates need truth | Recompute on read (or on curriculum change); set `completedAt`; transition Enrollment → `COMPLETED`; single transaction | Accurate completion | 2.1 | S |
| 4.2 | Unpublish vs. enrolled learners (BUG-06) | Paying users lose access | Enrolled users can read archived or unpublished courses they own; use `ARCHIVED` instead of unpublishing a course with learners | Customer trust | TD-02 | S |
| 4.3 | User profile API | Settings page | `GET/PATCH /api/v1/users/me`, `PUT /auth/password`, avatar via signed upload | Real settings | 3.3 | M |
| 4.4 | Idempotent publish endpoints (BUG-13) | Double-click bugs | `POST /courses/:id/publish`, `/unpublish`, or `PATCH status` | Predictable | — | S |
| 4.5 | Reorder endpoint | Authoring UX | `PUT /courses/:id/curriculum` with an ordered ID list, in a transaction | Drag-and-drop | 1.6 | S |
| 4.6 | Course archive and delete | Lifecycle, erasure | Soft delete with `archivedAt`; admin hard delete with cascade policy | Data hygiene | TD-06 | M |
| 4.7 | Structured errors | FE UX | Stable `code` field (`COURSE_NOT_FOUND`, `PAYMENT_REQUIRED`). The FE stops string-matching messages (`CourseDetail.tsx:499-502` matches on "payment" / "already enrolled"). | Robust clients | — | S |
| 4.8 | Health and readiness | Ops | `/api/health` (liveness) plus `/api/ready` (`SELECT 1`, migration version) | Real uptime monitoring | — | S |

## 5. Frontend improvements

| # | Item | Why | What changes | Benefit | Depends on | Cx |
|---|---|---|---|---|---|---|
| 5.1 | Course / section / lesson editing + reorder | Instructors can't fix mistakes; delete destroys progress | Wire `useUpdateCourse`; add update hooks for section/lesson; inline edit; drag-and-drop (dnd-kit) | Core authoring complete | 4.5 | M |
| 5.2 | Remove dead code (TD-01) and mock settings | Confusion, bundle size, PII forms | Delete unreachable components; hide Settings tabs that have no backend; drop `framer-motion` if unused | Smaller bundle; honest UI | — | S |
| 5.3 | Route-level code splitting (TD-14) | Mobile performance | `React.lazy` per page + `Suspense` skeletons | Main chunk ≈ −50% (estimate) | 5.2 | S |
| 5.4 | Single typed API client (TD-09/TD-10) | Consistency | Generated client; 401 interceptor; field-error mapping into react-hook-form | Fewer bugs | 2.4 | M |
| 5.5 | Role-guarded routes + admin landing (SEC-14, BUG-10) | UX correctness | `allowedRoles` on `/teacher/*`; `/admin` route | Clear navigation | — | S |
| 5.6 | Error boundaries + empty/error states | PRD Definition of Done | Route-level `errorElement`; consistent toasts | Resilience | — | S |
| 5.7 | Accessibility pass | WCAG 2.1 AA, procurement | Label icon buttons; focus management in player; contrast on dark player (`text-gray-600` on `gray-950`); axe in CI | Inclusive; sales-ready | 6.x tests | M |
| 5.8 | Responsive player | Mobile learners | Sidebar becomes a drawer (`Sheet`) below `md`; toggle inside layout flow | Mobile usability | — | S |
| 5.9 | Currency formatting (TD-18) | Multi-currency | `Intl.NumberFormat` with `course.currency` | Correct prices | — | S |
| 5.10 | SEO for catalog (optional) | Organic acquisition | Pre-render `/courses` and `/courses/:id` (meta tags, OG) | Discoverability | Product decision | M |

## 6. Database improvements

| # | Item | Why | What changes | Benefit | Depends on | Cx |
|---|---|---|---|---|---|---|
| 6.1 | FK indexes (TD-03) | Query cost at scale | Additive migration; `CONCURRENTLY` in prod | Stable latency | — | S |
| 6.2 | Single lifecycle field (TD-02) | Enables review/archive | Backfill `status` from `published`; code reads `status`; drop `published` and the `isPublished` columns one release later | Coherent state machine | 2.1 | M |
| 6.3 | Drop legacy progress structures (TD-04) | Simplify deletes | Remove `CourseProgress.subSectionId` and `_CompletedSections` | Less code | — | S |
| 6.4 | Uniqueness of order | Prevent ties | `@@unique([courseId, order])` on Section, `@@unique([sectionId, order])` on SubSection (deferred constraints, or two-phase reorder) | Integrity | 1.6, 4.5 | S |
| 6.5 | Search index | Search at scale | `pg_trgm` GIN on `title`, or a `tsvector` column with GIN | Fast search | — | S |
| 6.6 | Delete / retention policy (TD-06) | Erasure, hygiene | Per-relation `onDelete`; scheduled purge of LoginHistory past retention | Compliance | 3.8 | M |
| 6.7 | Session, AuditLog, Order, Payment, InstructorApplication tables | New features | Designed with the features, not ahead of them | — | per feature | — |
| 6.8 | Migration safety | Zero-downtime | Expand/contract pattern; CI check that migrations apply to a prod-schema snapshot; never edit applied migrations | Safe deploys | 8.2 | S |

## 7. Performance & scalability

| # | Item | Why | What changes | Benefit | Depends on | Cx |
|---|---|---|---|---|---|---|
| 7.1 | Clamp and paginate everything | API4 | `limit ≤ 50`; paginate reviews; `select` only needed columns | Bounded cost per request | 1.5 | S |
| 7.2 | Shared-store rate limiting | Serverless correctness | Upstash Redis (or Postgres) store for `express-rate-limit` | Real limits | — | S |
| 7.3 | HTTP caching for public catalog | Edge offload | `Cache-Control: public, s-maxage=60, stale-while-revalidate=300` on anonymous `GET /courses` and `/courses/:id`, and `Vary: Authorization` (or cookie) | Lower DB load | 1.2 | S |
| 7.4 | Prisma tuning on serverless | Connection storms | Keep pooled URL; `connection_limit=1–3` per instance; consider the Neon serverless driver adapter | Stable under spikes | — | S |
| 7.5 | Managed video delivery | Bandwidth, protection | Mux / Cloudflare Stream / Bunny with signed URLs | Adaptive streaming; analytics | 1.2 | M |
| 7.6 | Load test baseline | Know the limits | k6 script for the catalog → detail → enroll → progress path against staging | Capacity data | 8.2 | S |

## 8. DevOps & infrastructure

| # | Item | Why | What changes | Benefit | Depends on | Cx |
|---|---|---|---|---|---|---|
| 8.1 | Observability | Detect incidents | `pino-http` + request IDs + redaction; Sentry (FE + BE) with release tags; uptime check on `/api/ready`; log drain from Vercel | MTTR down | — | S–M |
| 8.2 | Environments | Safe changes | `dev` (local) → `preview` (Vercel preview + Neon branch per PR) → `staging` → `prod`; demo isolated | No testing in prod | 1.8 | M |
| 8.3 | Backup & DR | RPO/RTO | Confirm Neon PITR tier and retention; nightly logical `pg_dump` to separate storage; quarterly restore drill; written runbook (RPO ≤ 1h, RTO ≤ 4h as a starting target) | Survivable incidents | — | S |
| 8.4 | CI hardening | Quality gates | `--max-warnings 0`; `audit-level=high`; coverage thresholds; SHA-pinned actions; required checks and branch protection on `main` | Fewer regressions | 9.x | S |
| 8.5 | Secrets management | Rotation | Document `JWT_SECRET` rotation (dual-key verify window); Vercel env per environment; no secrets in seed | Key hygiene | 3.1 | S |
| 8.6 | Incident response | SOC 2 / DPDP | IR plan, severity matrix, contact list, breach-notification template | Readiness | 8.1 | S |

## 9. Testing & QA

| # | Item | Why | What changes | Benefit | Depends on | Cx |
|---|---|---|---|---|---|---|
| 9.1 | Regression tests for every Phase 0 fix | Lock in fixes | BE: XSS URL rejection, content gating, ban, param validation, ordering, P2002 → 409 | Prevent recurrence | Phase 0 | S |
| 9.2 | BE coverage of the remaining endpoints | Untested code paths | Section/lesson update/delete, publish rules, pagination bounds, unpublish with enrollments | Confidence | — | S |
| 9.3 | FE unit and component tests | Zero today | Vitest + React Testing Library + MSW: auth store, `api.ts`, `getVideoSrc`, CourseDetail enroll states, player progress | Catches UI regressions | — | M |
| 9.4 ✅ | End-to-end tests | Core loop | Playwright: sign up → browse → enroll → watch → complete; instructor create → add lesson → publish. Run against preview deployments. | Release confidence | 8.2 | M |
| 9.5 | Contract tests | FE/BE drift | Generated-client compile plus OpenAPI diff in CI | Drift caught at PR | 2.4 | S |
| 9.7 | **Tenant isolation tests** | CLAUDE.md §3 and §8 | For every tenant-owned resource: a user of org A gets 404 on org B's data (read, update, delete, list, search, export). Tampered `X-Org-Id` is refused. Multi-membership users only see the active org. Run in CI on every PR. | Proof of isolation | 2.8 | M |
| 9.8 | Migration and rollback tests | CLAUDE.md §8 | CI applies all migrations to an empty DB and to a copy of the previous release's schema. Each migration ships with a documented rollback (down script or expand/contract plan). | Safe schema changes | 8.2 | S |
| 9.6 | Security tests | Continuous | OWASP ZAP baseline against preview; CodeQL; axe for accessibility | Evidence for audits | 8.2 | S |

## 10. New enterprise features

Sequenced by business value and prerequisites. Each one gets a short design doc (ADR) before build.

| # | Feature | Why | Key design points | Depends on | Cx |
|---|---|---|---|---|---|
| 10.1 | **Admin console** | Operate the platform | Users (search, ban, role), instructor applications, course moderation (feature, suspend), audit-log viewer, enrollment lookup | 2.1, 2.3, 3.6 | L |
| 10.2 | **Payments (Razorpay)** | Revenue (INR) | `Order` → Razorpay order → **webhook-driven** enrollment (signature verified, idempotency key); refunds → `REFUNDED`; GST invoices; coupons later; never store card data | 1.2, 2.1, 2.7, 3.6, 7.5 | L |
| 10.3 | **Transactional email** | Recovery, receipts | Provider (Resend/Postmark/SES); templated; queued; unsubscribe for marketing | 2.7 | M |
| 10.4 | **Secure media pipeline** | Paid content, uploads | Signed direct-to-storage uploads (S3/R2) for documents and thumbnails; video provider for streams; virus scan for uploads | 7.5 | L |
| 10.5 | **Assessments** | Learning outcomes | Redesign Quiz/Question from the draft schema; server-side grading; attempt limits; question bank; anti-cheat basics (shuffling, time limits) | 2.1, 4.1 | L |
| 10.6 | **Certificates** | Motivation, shareability | Issued on `COMPLETED` (and quiz pass); PDF generation; public verification URL `/verify/:certificateId` | 4.1, 10.5 | M |
| 10.7 | **Notifications (in-app)** | Engagement | `Notification` model plus bell; events from services; preferences | 2.7 | M |
| 10.8 | **Instructor analytics** | Retention of instructors | Enrollments over time, completion funnel, per-lesson drop-off; materialised daily rollups | 3.6 (events) | M |
| 10.9 | **Reviews & ratings** | Social proof | Enrolled-only, one per user, moderation, aggregate on course | 10.1 | S |
| 10.10 | **Organisation administration** | Institutional and corporate sales | Built on 2.8: org settings and branding, invite and remove members, assign teachers, cohorts/classes, seat licences, org-scoped reports, bulk CSV enrollment | 2.8, 10.1 | L |
| 10.11 | **SSO (OIDC/SAML) + SCIM** | Enterprise and institutional buyers | Via WorkOS / Auth0 / Keycloak, layered on the session model from 3.1; per-org IdP config; just-in-time membership | 3.1, 2.8 | L |
| 10.12 | **Guardian (parent) accounts** | Parents are a stated customer group | `GuardianLink(guardian, learner, consentRecord)`; verified consent before processing a minor's data; guardian read-only view of progress; DPDP and COPPA children's-data controls (no behavioural tracking or targeted ads for minors) | 2.8, 3.8 | L |

---

## Decisions

**Settled by CLAUDE.md (2026-11-28):**
- **Target market:** both B2C and B2B (institutions and corporate training). Multi-tenancy is required and starts in Phase 2 (item 2.8).
- **Minors:** in scope (parents are a customer group). Children's-data controls are part of the privacy baseline (3.8) and guardian accounts (10.12).

**Still needed from you:**

1. **Demo.** Should the public demo stay live alongside a real product? If yes, it gets its own database (1.8).
2. **Payment provider and video provider.** Razorpay and Mux/Cloudflare Stream are suggested defaults.
3. **Tenant routing.** Subdomain per organisation (`acme.example.com`) or an organisation switcher on one domain? Recommendation: a switcher first, with subdomains added later for white-labelling.
4. **Approval to start Phase 0.** Fixes would land in small, separately reviewable commits on the working branch, with tests, following CLAUDE.md §10.
