# Current Platform Audit

Audit date 2026-11-28 · backend `4e28df2` · frontend `032de1e`
Paths are relative to each repo: **BE** = `Ed-Tech-Platform-backend`, **FE** = `Ed-Tech-Platform-frontend`.
Finding IDs (SEC-, BUG-, TD-, ARC-) are shared across all audit documents.

---

## Part 1 — Codebase discovery

### 1.1 How this was verified

| Check | Result |
|---|---|
| BE `npx tsc --noEmit` | ✅ passes |
| BE `npm test` (Vitest + Supertest against real Postgres 16) | ✅ 22 / 22 pass (auth 9, courses 7, enrollment/progress 6) |
| FE `npm run lint` | ✅ 0 errors, 9 warnings (hooks deps, fast-refresh) |
| FE `npm run build` (`tsc -b && vite build`) | ✅ passes. Main chunk is 430 KB (122 KB gzip), plus react 209 KB, motion 130 KB, query 39 KB |
| `npm audit --omit=dev` | ❌ BE: 8 advisories (1 critical, 5 high). FE: 8 (6 high, 2 moderate) |
| Live probe of the API (throwaway DB) | 30 behaviours exercised. Results are cited inline as *(probe)* |
| Headless-browser check of the built FE | Stored-XSS payload executed in the app origin *(browser)* |
| Git history secret scan | No real credentials found. Only placeholders in old docs. |

### 1.2 Technology inventory

| Layer | Technology (version in lockfile) | Notes |
|---|---|---|
| Frontend | React 18.3, Vite 6.2, TypeScript 5.7, React Router 6, TanStack Query 5, Zustand 5 (persisted), Tailwind 4, shadcn/ui (Radix), react-hook-form + Zod, Sonner, framer-motion | SPA. Deployed with Vercel `@vercel/static-build` (legacy `builds` config) |
| Backend | Node 20/22, Express 4.21, TypeScript 5.7, Prisma 6.2, Zod 3.23, jsonwebtoken 9.0.2, bcryptjs 2.4, helmet 8, cors, express-rate-limit 7 | Single Express app exported as a Vercel serverless function (`src/index.ts`) |
| Database | PostgreSQL (Neon in prod; pooled URL plus direct URL for migrations) | 37 Prisma models, 3 migrations |
| CI | GitHub Actions. BE: `tsc` plus integration tests on Postgres 16. FE: lint, build (Node 20 & 22), `npm audit --audit-level=critical` | No coverage, e2e or deploy gating |
| Hosting | Vercel (FE and BE on separate `*.vercel.app` hosts) + Neon | Production build runs `migrate deploy && db seed && tsc` |

### 1.3 Discovery by area

| Area | What actually exists (verified) | Key files |
|---|---|---|
| **Frontend architecture** | Route tree in one file. Each page owns its data hooks (TanStack Query). Auth state in a Zustand store persisted to `localStorage`. Thin `fetch` wrapper. No error boundary, no lazy routes. | FE `src/routes/index.tsx`, `src/lib/api.ts`, `src/hooks/use-auth.ts`, `src/hooks/queries/*` |
| **Backend architecture** | Layered as routes → controllers. Controllers hold validation, authorization and Prisma calls. Central error handler and uniform response envelope. No service layer. | BE `src/app.ts`, `src/routes/*`, `src/controllers/*`, `src/middlewares/*` |
| **Database** | 37 models. Only about 8 are core, and roughly 21 are never touched by code. Unique constraints on enrollment and progress. Few indexes on foreign keys. | BE `prisma/schema.prisma`, `prisma/migrations/*` |
| **AuthN** | Email + password. bcrypt cost 10. HS256 JWT with 24h expiry, returned in the JSON body and stored by the FE in `localStorage`. No refresh, logout, reset, verification or MFA. | BE `src/controllers/auth.controller.ts`, `src/middlewares/auth.ts`; FE `src/hooks/use-auth.ts` |
| **AuthZ / roles** | Enum `ADMIN, INSTRUCTOR, STUDENT, MODERATOR, SUPPORT`. `requireRole()` plus per-resource ownership checks. Only STUDENT and INSTRUCTOR can be self-assigned. ADMIN exists only if inserted by hand. MODERATOR and SUPPORT have no behaviour. | BE `src/middlewares/auth.ts:83`, controllers |
| **Third-party integrations** | None at runtime. Video is a YouTube embed or a direct URL. Thumbnails are arbitrary URLs. | FE `src/pages/learn/CoursePlayer.tsx:23` |
| **Admin dashboard** | None. Admins share the instructor menu. Login sends admins to `/student`. | FE `src/pages/dashboard/DashboardLayout.tsx`, `src/pages/auth/Login.tsx:31` |
| **Student features** | Catalog, detail, free enrollment, player, mark complete, "My courses" with %, overview. | FE `pages/courses/*`, `pages/learn/CoursePlayer.tsx`, `pages/dashboard/components/{Overview,Courses}.tsx` |
| **Instructor features** | Create course (form), add or delete sections and lessons, publish or unpublish, list own courses with enrollment counts. **No editing** of course, section or lesson, although the API supports it. | FE `pages/instructor/*` |
| **Course / LMS** | Course → Section → SubSection (lesson). Types: VIDEO, DOCUMENT and others. The player renders every type as video. | BE `course/section/subsection.controller.ts` |
| **Assessments** | Schema only (`Quiz`, `Question`, `QuizAttempt`, `Assignment`, `AssignmentSubmission`). No API, no UI. `Assignments.tsx` is an unrouted mock. | BE `schema.prisma:185-275` |
| **Payments** | Not implemented. Paid enrollment returns 402. `Enrollment.paymentId` is unused. The Settings "Payment Methods" and "Bank Information" screens are static UI. | BE `enrollment.controller.ts:23` |
| **Notifications / email** | Schema only (`Notification`, `DeviceToken`). No email provider. The header bell is decorative. | FE `components/ui/header.tsx` |
| **Files / media** | None. Everything is an externally hosted URL. | — |
| **Reporting / analytics** | `CourseAnalytics` model unused. The only metric is `_count.enrollments`. | — |
| **Deployment** | Vercel for both apps. Migrations and **demo seed run on every production build**. | BE `package.json:12`, `prisma/seed.ts`; FE `vercel.json` |
| **Environment config** | BE fails fast if `JWT_SECRET` or `DATABASE_URL` is missing. The secret's length and entropy are not validated. FE uses `VITE_API_URL`. FE `.gitignore` does not ignore plain `.env`. | BE `src/index.ts`, `.env.example`; FE `.gitignore` |
| **Logging / monitoring** | `console.error` for 5xx only. No request logging, IDs, metrics, tracing or alerting. `/api/health` does not touch the DB. | BE `src/middlewares/errorHandler.ts:30`, `src/app.ts:39` |
| **Tests / CI** | Good BE integration suite. **Zero FE tests.** No coverage, e2e or contract tests. | BE `tests/*`, both `.github/workflows/ci.yml` |

---

## Part 2 — Progress report (categories A–F)

Priority: **Critical** (exploitable or data-loss now) · **High** (blocks production or causes user-visible failure) · **Medium** (degrades quality, security depth or scale) · **Low** (hygiene).

### A. Fully implemented and working

| Feature | Paths | Status | Observations | Business impact | Priority |
|---|---|---|---|---|---|
| Sign up / log in | BE `auth.controller.ts`; FE `pages/auth/*`, `use-auth.ts` | ✅ Working, tested | Zod validation, admin self-signup blocked, uniform 401 for bad credentials. Hardening needed (see SEC-03/04/07). | Core funnel works | — |
| Public catalog + search + level filter + pagination | BE `course.controller.ts:106`; FE `pages/courses/CourseListing.tsx` | ✅ Working, tested | ILIKE search, published-only. Missing param validation (BUG-08). | Discovery works | — |
| Draft visibility rules | BE `course.controller.ts:294-300`, `middlewares/auth.ts:60` | ✅ Working, tested | Drafts return 404 except to their owner or an admin | Prevents premature exposure | — |
| Course authoring (create, add/delete sections and lessons, publish) | BE `course/section/subsection.controller.ts`; FE `pages/instructor/*` | ✅ Working | Ownership enforced on every mutation (tested). Publish requires at least one lesson. | Instructors can ship content | — |
| Free enrollment | BE `enrollment.controller.ts:5`; FE `CourseDetail.tsx` | ✅ Working, tested | One per user (DB unique). Draft and paid courses refused. | Core funnel works | — |
| Per-lesson progress | BE `progress.controller.ts`; FE `CoursePlayer.tsx`, `use-progress.ts` | ✅ Working, tested | Idempotent. Rejects lessons from other courses. | Learner motivation | — |
| Dashboards (student enrollments %, instructor courses + counts) | FE `pages/dashboard/components/{Overview,Courses}.tsx` | ✅ Working | Real data via TanStack Query | Retention | — |
| Uniform API envelope and error handler | BE `middlewares/errorHandler.ts` | ✅ Working | Zod errors mapped to field-level 400s | Predictable FE handling | — |
| Backend integration tests + CI | BE `tests/*`, `.github/workflows/ci.yml` | ✅ Working | Real DB, no mocks. Covers access-control edge cases. | Safe refactoring | — |

### B. Implemented but requiring improvement

| ID | Feature | Paths | Status | Observations | Business impact | Priority |
|---|---|---|---|---|---|---|
| SEC-03 | Session handling | FE `use-auth.ts:56`, `lib/api.ts:3`; BE `auth.controller.ts:52,95` | ⚠️ | JWT in `localStorage` (readable by any XSS). 24h lifetime, no refresh or revocation, no server logout. | Account takeover blast radius; users cannot end sessions | **High** |
| SEC-07 | Brute-force protection | BE `app.ts:33-37` | ⚠️ | One global 200 req / 15 min per IP, in-memory (per serverless instance). No auth-specific limit, no lockout. Failed logins not recorded (*probe*: 0 `hasError` rows). | Credential stuffing feasible | **High** |
| SEC-05 | Instructor onboarding | BE `auth.controller.ts:14`, `course.controller.ts:18` | ⚠️ | Anyone can self-register as INSTRUCTOR and publish instantly. Instructors can set `featured` and `isPrivate` themselves. `CourseStatus.REVIEW` exists but is unused. | Spam, abuse and malware-link courses; catalog integrity | **High** |
| BUG-04 | Expired-token UX | FE `lib/api.ts:24-25`, `routes/protectedRoute.tsx` | ⚠️ | After 24h every call fails, but `isAuthenticated` stays true. No 401 interceptor and no logout button (BUG-03), so the user is stuck. | Daily-active users see broken dashboards | **High** |
| BUG-05 | Progress accuracy | BE `progress.controller.ts:98-112` | ⚠️ | % is recomputed only when a lesson is completed, so it goes stale when lessons are added or removed (*probe*: stays 100% after a new lesson). `completedAt` is never set. Enrollment never becomes `COMPLETED`. | Wrong completion data, which blocks certificates | Medium |
| BUG-07 | Error mapping | BE `middlewares/errorHandler.ts` | ⚠️ | Prisma `P2002` / `P2025` and body-parser `413` surface as 500 (*probe*: concurrent double-enroll gives `[500, 201]`; a 200 KB body gives 500). | Noisy alerts; misleading clients | Medium |
| BUG-08 | Query/path validation | BE `course.controller.ts:112-162`, all `Number(req.params.*)` | ⚠️ | `?page=abc`, `?page=-5`, `?level=FOO`, `?tags=a`, `/courses/abc` all return **500** (*probe*). `?limit=100000` is accepted. | Easy DoS amplification; 5xx noise | **High** |
| BUG-13 | Publish endpoint | BE `course.controller.ts:206` | ⚠️ | `PUT /publish` toggles state, so it is not idempotent and a double-click flips it twice. Unpublishing also requires content. | Accidental unpublish | Low |
| TD-09 | FE HTTP clients | FE `use-auth.ts:30-105` vs `lib/api.ts` | ⚠️ | Two fetch implementations and two `API_URL` definitions. `api.ts` crashes on non-JSON bodies (gateway 502/504 HTML). | Inconsistent error handling | Low |
| SEC-11 | Frontend security headers | FE `vercel.json` | ⚠️ | No CSP, HSTS, `X-Frame-Options` or `Referrer-Policy` on the SPA. (BE has helmet.) | A CSP would have blocked SEC-01 | Medium |
| — | Course search | BE `course.controller.ts:126` | ⚠️ | `ILIKE '%term%'` over `description` (TEXT) with no trigram or FTS index, so every search is a sequential scan | Slow search beyond ~100k courses | Low |

### C. Partially implemented

| ID | Feature | Paths | Status | Observations | Business impact | Priority |
|---|---|---|---|---|---|---|
| BUG-11 | Course & curriculum editing | FE `hooks/queries/use-courses.ts:73` (`useUpdateCourse` unused); BE `PUT /courses/:id`, `/sections/:id`, `/subsections/:id` | 🟡 API only | No UI to edit title, price, thumbnail, section or lesson. Instructors must delete and re-create, which **destroys learner progress** (cascade). | Instructor friction; data loss | **High** |
| BUG-02 | Lesson types | FE `CoursePlayer.tsx:252`, `CourseEditor.tsx:133` | 🟡 | Editor offers "Document", but the player always renders `<video>` | Document lessons are broken | **High** |
| BUG-09 | Account settings | FE `pages/dashboard/components/{Setting,Profile,Address,PasswordUpdate,PaymentMethod,Notification,BankInformation}.tsx` | 🟡 UI only | Six tabs of forms with no submit handlers and no API. Collects bank and payment details visually. Teacher menu has no settings. | Users think changes are saved; trust and compliance risk | **High** |
| — | Tags / subjects / prerequisites / outcomes | BE `course.controller.ts:55-81` | 🟡 | Accepted on create and shown on detail. No CRUD for Tag or Subject, so tag/subject IDs can't be discovered and the FE never sends them. Not editable after create. | Weak catalog taxonomy | Low |
| — | Reviews & ratings | BE `course.controller.ts:281` | 🟡 read-only | Included (unbounded) in course detail. No way to create one. | — | Low |
| — | Roles MODERATOR / SUPPORT / ADMIN | BE `schema.prisma:630`; FE `use-auth.ts:32` | 🟡 | ADMIN can bypass ownership but has no UI. MODERATOR and SUPPORT are mapped to "teacher" with no privileges. | No ops tooling | Medium |
| — | Login history | BE `auth.controller.ts:103` | 🟡 | Successful logins only. Stores IP + UA forever. No UI. | Weak forensic value; privacy retention gap | Medium |
| — | Header (search, notifications, avatar) | FE `components/ui/header.tsx` | 🟡 static | Search does nothing. Bell shows a permanent unread dot. Avatar always shows "US". | Perceived quality | Low |

### D. Not implemented

| Feature | Evidence | Business impact | Priority |
|---|---|---|---|
| Payments / subscriptions / refunds / invoices | 402 stub; Phase 2 in FE `docs/PRD.md` | No revenue | High (business) |
| Password reset, email verification, change password | Schema fields only (`User.resetPasswordToken`, `isEmailVerified`) | Account recovery impossible; support load | **High** |
| Logout (server) / session management | No endpoint (*probe*: 404) | See SEC-03 | **High** |
| Admin console (users, courses, moderation, bans) | None | Cannot operate the platform safely | **High** |
| Email / in-app notifications | None | No enrollment receipts or re-engagement | Medium |
| Quizzes, assignments, grading | Schema only | No assessment, so limited learning value and no accreditation | Medium |
| Certificates | Schema only | Key learner motivator | Medium |
| Media upload / secure video delivery | None | Paid video can't be protected (see SEC-02) | High (before payments) |
| Analytics / reporting | Unused `CourseAnalytics` | Instructors are blind; no business KPIs | Medium |
| Discussions, notes, bookmarks, announcements, support tickets | Schema only | Engagement features | Low |
| Course deletion / archiving | No endpoint; no `onDelete` policies | Content can't be retired | Medium |
| User profile API (`/users/me`) | *probe*: 404 | Settings can't work | Medium |
| API versioning | `/api/v1/*` gives 404 | Breaking changes hit all clients at once | Medium |
| Observability (structured logs, tracing, error tracking, alerts) | None | Incidents found by users | **High** |
| Backup / DR plan, runbooks | None in repo | Unknown RPO/RTO | **High** |
| Frontend tests (unit, component, e2e) | None | Regressions ship (BUG-01/02/03 would have been caught) | **High** |
| Privacy (export, deletion, consent, retention, policy pages) | None | GDPR / DPDP exposure | High (before real users) |
| Accessibility programme | 0 `aria-label` outside UI primitives | Excludes users; procurement blocker | Medium |
| Multi-tenancy (institutions, corporate training) | None. No organisation, membership or tenant column anywhere in the schema. | **Required** (CLAUDE.md §2–3). Blocks every B2B sale. | **High** |

### E. Broken or potentially problematic

| ID | Issue | Paths | Verified? | Business impact | Priority |
|---|---|---|---|---|---|
| **SEC-01** | **Stored XSS → token theft.** Lesson `content` accepts any string. The player treats any URL *containing* `youtube.com` as an iframe `src`. `javascript:…//youtube.com` runs in the app origin and can read `localStorage['auth-storage']`. | BE `subsection.controller.ts:15`; FE `CoursePlayer.tsx:23-50` | ✅ probe (201 accepted) + browser (payload executed, token read) | Any self-registered instructor can take over every enrolled student's account | **Critical** |
| **SEC-02** | Lesson content URLs for non-free lessons in paid courses are returned to anonymous users | BE `course.controller.ts:275` | ✅ probe | Paywall bypass; content piracy | **High → Critical before payments** |
| **SEC-04** | Banned or inactive users can log in, and existing tokens keep working | BE `auth.controller.ts:77`, `middlewares/auth.ts:42` | ✅ probe (200 / 200) | Moderation is impossible | **High** |
| **SEC-10** | Known-vulnerable production dependencies (BE critical `proxy-addr`; high `express`, `body-parser`, `jws`, `path-to-regexp`, `zod`. FE high `react-router` open-redirect, `vite`, `rollup`, `zod`) | both `package-lock.json` | ✅ `npm audit` | Known CVEs in the request path | **High** |
| **SEC-12** | Production build seeds demo data on every deploy. It deletes all enrollments and progress for the demo instructor's courses and resets the demo passwords, which are published. | BE `package.json:12`, `prisma/seed.ts:116-129` | ✅ code | Real learner data loss once the DB has real users; demo defacement | **High** |
| **BUG-01** | Curriculum order is undefined. The editor always sends `order: 0` for sections, and the API never applies `orderBy` to sections or lessons. | FE `CourseEditor.tsx:40`; BE `course.controller.ts:275` | ✅ probe (orders stored `[0,0]`) | Lessons appear shuffled | **High** |
| **BUG-03** | No logout control in the app shell. It exists only on `/unauthorized`. | FE `components/ui/header.tsx`, `pages/Unauthorized.tsx:21` | ✅ code | Shared-device risk; stuck sessions | **High** |
| BUG-06 | Unpublishing a course locks enrolled learners out (detail returns 404, so the player is blank) while progress writes still succeed | BE `course.controller.ts:296`, `progress.controller.ts` | ✅ probe (404 / 200) | Paying learners lose access | Medium |
| SEC-06 | Token accepted from the JSON body and from `Authorization` without the `Bearer` prefix. `req.cookies` is referenced but cookie-parser isn't installed. | BE `middlewares/auth.ts:28-31` | ✅ probe | Tokens end up in logs and bodies; widens CSRF surface | Medium |
| SEC-08 | Account enumeration ("Email already registered", plus a timing difference on login for unknown emails) | BE `auth.controller.ts:30,80` | ✅ code | Targeted phishing / stuffing | Medium |
| BUG-10 | ADMIN users land on `/student` after login | FE `Login.tsx:31` | ✅ code | Admin UX | Low |
| BUG-12 | FE `EnrollmentStatus` includes `CANCELLED` and `SUSPENDED`, which don't exist in the BE enum. Types are hand-copied. | FE `types/course.ts:4` | ✅ code | Silent contract drift | Low |
| SEC-14 | FE routes have no role guard; students can open `/teacher/*` (the API still refuses) | FE `routes/index.tsx:41-66` | ✅ code | Confusing UX; no data leak | Low |
| SEC-15 | FE `.gitignore` covers `.env*.local` but not `.env` | FE `.gitignore` | ✅ code | Accidental commit of env files | Low |

### F. Recommended new features (business-driven)

| Feature | Why | Depends on | Priority |
|---|---|---|---|
| Razorpay checkout + webhook-driven enrollment, refunds, invoices (GST) | Revenue. INR is the default currency. | SEC-02 fix, idempotent webhooks, audit log | High |
| Secure video hosting (Mux / Cloudflare Stream / Bunny) with signed playback | Protects paid content; adaptive streaming; analytics | Media module, SEC-02 | High |
| Instructor application & course review workflow (`DRAFT → REVIEW → PUBLISHED`) | Content quality and abuse control | Admin console, single status field (TD-02) | High |
| Admin console: users (ban, role), courses (feature, suspend), audit log viewer | Operability, SOC 2 evidence | Audit log, RBAC permissions | High |
| Transactional email (welcome, verify, reset, receipt) | Account recovery; trust | Email provider, job queue | High |
| Quizzes with auto-grading → certificates on completion (verifiable ID + public URL) | Learning outcomes; shareable proof | Correct progress (BUG-05) | Medium |
| Instructor analytics (enrollments, completion funnel, drop-off per lesson) | Instructor retention | Event table or analytics pipeline | Medium |
| Course reviews & ratings (enrolled learners only) | Social proof; ranking | Moderation tooling | Medium |
| Resume where I left off, notes with video timestamps | Engagement | `lastSubSectionId` on progress | Low |
| Organisations, memberships, cohorts, seat licences | Required for institutions and corporate customers | Tenancy foundation (docs/ENTERPRISE_ROADMAP.md item 2.8) | **High** |
| Guardian (parent) accounts linked to learners, with consent | Parents are a stated customer group; minors' data is in scope | Tenancy foundation, consent records, privacy baseline | **High** |
| SSO (SAML/OIDC) and SCIM provisioning | Enterprise and institutional buyers | Session rework (3.1), organisations | Medium |
