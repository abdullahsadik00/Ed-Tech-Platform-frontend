# Architecture Audit

Audit date 2026-11-28 · backend `4e28df2` · frontend `032de1e`

## 0. Review areas at a glance

| Area | Rating | Headline | Detail |
|---|---|---|---|
| Code organisation | 🟡 | Clear `routes/controllers/middlewares` split (BE) and `pages/hooks/components` split (FE). No service or domain layer. ~35% of non-primitive FE code is unreachable. | §2.4 ARC-01, §2.10 |
| Module boundaries | 🔴 | No domain modules. Section routes live under the course router, and enrollment routes are split across `course.routes.ts` and `enrollment.routes.ts`. Any controller can touch any table. | §2.4, RECOMMENDED_ARCHITECTURE.md §3 |
| Database design | 🟡 | Sound core relations and unique constraints. Dual lifecycle fields, legacy progress tables, missing FK indexes, ~21 speculative models, no delete policy, no tenant key. | §2.7, TECHNICAL_DEBT.md TD-02…06 |
| API consistency | 🟡 | Uniform envelope and error shape. No versioning or OpenAPI. Raw Prisma rows returned. Toggle endpoint. 500s on bad params. | §2.4 ARC-02, §3 |
| Dependency management | 🟡 | Lockfiles and `npm ci` ✅. 16 advisories, mismatched `@types`, duplicated Radix and router packages, no Dependabot. | TECHNICAL_DEBT.md TD-07, SECURITY_AUDIT.md SEC-10 |
| Authentication & authorisation | 🔴 | Ownership checks ✅. Token in `localStorage`, no revocation, bans ignored, instructor self-signup, scattered role checks. | §2.4 ARC-03/04, SECURITY_AUDIT.md |
| Tenant isolation readiness | 🔴 | **Not started.** See §5. | §5 |
| Performance bottlenecks | 🟡 | Fine at current scale. Unbounded queries, non-indexed search, 430 KB main bundle, no caching. | §2.7, §2.9 |
| Technical debt | 🟡 | Moderate and concentrated, so it's payable incrementally. | TECHNICAL_DEBT.md |

## 1. As-built architecture

```mermaid
flowchart LR
  subgraph Browser
    SPA["React SPA (Vite)<br/>TanStack Query · Zustand(persist→localStorage)"]
  end
  subgraph Vercel_FE["Vercel: ed-tech-platform-frontend-*.vercel.app"]
    Static["Static assets + SPA fallback<br/>(no security headers)"]
  end
  subgraph Vercel_BE["Vercel: ed-tech-platform-backend-*.vercel.app"]
    Express["Express app as one serverless function<br/>helmet · cors · rate-limit(in-memory) · json"]
    Routes["routes/*"] --> Ctrl["controllers/*<br/>(validation + authZ + Prisma)"]
  end
  Neon[("Neon PostgreSQL<br/>pooled + direct URLs")]
  YT["YouTube / arbitrary video & image URLs"]

  SPA -- "HTTPS JSON, Bearer JWT" --> Express
  Static --> SPA
  Express --> Routes
  Ctrl -- Prisma --> Neon
  SPA -- "iframe / video / img" --> YT
```

**Shape:** a two-tier monolith. That is the right choice for this stage, and I recommend keeping it.

## 2. Assessment against the ten questions

### 2.1 Implemented properly ✅
- **Response contract.** `{ success, data }` / `{ hasError, message, errors }` is used consistently (BE `middlewares/errorHandler.ts`, every controller).
- **Validation on writes.** Every POST/PUT body goes through Zod before Prisma. Zod issues are mapped to field-level 400s.
- **Ownership authorization.** Every section and lesson mutation resolves its parent course and checks `instructorId` (`assertInstructorOwnsCourse`, `assertInstructorOwnsSection`). Tests cover cross-instructor attempts.
- **Draft visibility.** `optionalAuthenticate` lets one endpoint serve both public and owner views without leaking drafts (`course.controller.ts:294`).
- **Idempotent progress.** `SubSectionProgress` has `@@unique([courseProgressId, subSectionId])` with an upsert, and a cross-course lesson check.
- **Serverless-aware bootstrap.** `trust proxy 1`, the app is exported for Vercel, there is a Prisma singleton, and `directUrl` is used for migrations.
- **Server state on the frontend.** TanStack Query with query-key factories and targeted invalidation (`hooks/queries/*`).
- **Tests.** Real-database integration tests with deterministic resets (`tests/helpers.ts`).

### 2.2 Partially implemented 🟡
- **Role model.** Five roles in the enum, but only two have behaviour. No permission layer, so authorization is role strings sprinkled across routes and controllers (ARC-03).
- **Course lifecycle.** Both `published: Boolean` and `status: CourseStatus` exist. Only `published` is used. `REVIEW`, `ARCHIVED` and `SUSPENDED` are unreachable (TD-02).
- **Progress model.** Per-lesson rows work. The aggregate `%` is a denormalised cache that is only refreshed on completion (BUG-05). The legacy `CourseProgress.subSectionId` and `_CompletedSections` M2M are still present and force clean-up code in two delete handlers (`section.controller.ts:99-110`, `subsection.controller.ts:100-109`).
- **Frontend role routing.** `ProtectedRoute` supports `allowedRoles`, but no route uses it (`routes/index.tsx`).

### 2.3 Missing ❌
- Service / domain layer, shared contract (OpenAPI), API versioning, background jobs, caching, object storage, email, observability, audit log, admin surface. See the feature matrix.

### 2.4 Poorly architected ⚠️
| ID | Issue | Evidence | Consequence |
|---|---|---|---|
| ARC-01 | **Controllers do everything.** HTTP parsing, Zod, authorization, multi-step Prisma writes and response shaping all live in one function. | e.g. `progress.controller.ts:55-127` (6 sequential queries, not in a transaction) | Business rules can't be reused (e.g. by a payment webhook that must enrol). Partial writes are possible. Testing needs HTTP. |
| ARC-02 | **Public read model = full write model.** `getCourseById` returns raw Prisma rows with every lesson's `content`, `downloadUrl` and `transcript`, plus unbounded reviews. | `course.controller.ts:269-292` | Root cause of SEC-02. Payload grows with reviews. Any new column leaks automatically. |
| ARC-03 | **Authorization is implicit and scattered.** `requireRole('INSTRUCTOR','ADMIN')` appears in routers, `createCourse` re-checks the role inside, and ownership checks are copy-pasted in three files. | `course.routes.ts`, `course.controller.ts:44`, `section.controller.ts:16`, `subsection.controller.ts:23` | Easy to miss a check on new endpoints (OWASP API1/API5). |
| ARC-04 | **Session lives in `localStorage` across two sites.** The FE and BE are on different registrable domains (`*-frontend-*.vercel.app` vs `*-backend-*.vercel.app`, and `vercel.app` is on the Public Suffix List). | `use-auth.ts:56`, BE `app.ts:25` | Moving to httpOnly cookies needs the API served same-site: a Vercel rewrite `/api/* → backend`, or a custom domain pair. Plan this before the auth rework. |
| ARC-05 | **Deploy pipeline mutates production data.** `vercel-build` runs the seed. | BE `package.json:12` | Real data loss once real users exist (SEC-12). |
| ARC-06 | **Schema designed ahead of the product.** 37 models, about 21 unused, with no `onDelete` policy on most relations. | `schema.prisma` | Large migration surface. Models will be reshaped once real requirements arrive (e.g. `Bookmark` has no target; `Assignment.User` is ambiguous). |

### 2.5 Duplicated 🔁
- Two HTTP clients and two `API_URL` constants on the FE (`use-auth.ts:30`, `lib/api.ts:1`).
- Ownership checks repeated three times (ARC-03). Note too that `updateCourse` and `publishCourse` inline the same check (`course.controller.ts:192,218`).
- Lifecycle state stored twice (`published` / `status`, `Section.isPublished`, `SubSection.isPublished` unused).
- Hand-maintained types on both sides (`FE src/types/course.ts` mirrors Prisma by hand; drift already exists, BUG-12).
- `docs/API.md` (BE) and `docs/ARCHITECTURE.md` (FE) describe the API by hand, so they will drift.
- Two mock "My Course" implementations (`MyCourse.tsx` + four tabs, about 1.9k lines, unrouted) next to the real `Courses.tsx`.

### 2.6 Technical debt
See `TECHNICAL_DEBT.md`. Top items: TD-01 dead FE code (~2.3k lines), TD-02 dual status fields, TD-03 missing FK indexes, TD-07 dependency hygiene, TD-08 no service layer.

### 2.7 Scalability risks 📈
| Risk | Where | When it bites | Mitigation |
|---|---|---|---|
| In-memory rate limiter on serverless. Each cold instance has its own counter, so the effective limit is `200 × instances`. | BE `app.ts:33` | Immediately under attack | Shared store (Upstash Redis or Postgres), plus per-route limits |
| Unbounded `limit` and unbounded `reviews` include | `course.controller.ts:161,281` | First popular course; any scraper | Clamp `limit ≤ 50`; paginate reviews separately |
| `ILIKE '%q%'` on TEXT without an index | `course.controller.ts:126` | ~10⁵ courses | `pg_trgm` GIN index, or Postgres FTS (`tsvector`) |
| Missing FK indexes (Postgres does not auto-index FKs) | `Section.courseId`, `SubSection.sectionId`, `Course.instructorId`, `Enrollment.courseId`, `CourseProgress.courseId`, `LoginHistory.userId`, `RatingAndReview.courseId` | Joins and counts in catalog/detail/progress as tables grow | One additive migration |
| Progress recompute = 2 `COUNT`s per click | `progress.controller.ts:99-104` | Large courses × concurrent learners | Fine for now. Move to a transaction plus incremental counts later. |
| Connection usage per serverless instance | Prisma on Vercel | Traffic spikes | Already on the Neon pooler. Keep `connection_limit` low and consider Prisma Accelerate or the driver adapter. |
| Video served from third parties | FE player | Paid content | Managed video provider with signed URLs |

Nothing here calls for microservices. Every item is fixable inside the monolith.

### 2.8 Security risks
Summarised here; full detail in `SECURITY_AUDIT.md`. The architectural roots are ARC-02 (no read DTOs), ARC-03 (implicit authZ), ARC-04 (token storage) and ARC-05 (seed in prod).

### 2.9 Performance risks
- FE main chunk is 430 KB (122 KB gzip) with **no route-level code splitting**. The player, editor and settings all load on the landing page. `framer-motion` (130 KB) is only used by the settings mock-ups and an unused carousel.
- No HTTP caching on public catalog endpoints. Responses are not cacheable at Vercel's edge.
- TanStack Query defaults: `retry: 3` on 401/403/404 makes failures slow, and `refetchOnWindowFocus` is on for everything.
- `CoursePlayer` recomputes `sections` each render (lint warning `react-hooks/exhaustive-deps` at `CoursePlayer.tsx:84`).

### 2.10 Maintainability risks
- No contract between FE and BE beyond hand-copied types.
- No FE tests, so every refactor is manual QA.
- About 35% of the FE code outside `components/ui` (2.3k of 6.6k lines) is unreachable mock-ups that look like features.
- Docs claim things that aren't true. FE `docs/ARCHITECTURE.md` "Security Notes" implies validation is complete. BE README says `npm run dev` "with reload", but `ts-node` doesn't watch.

## 3. Frontend ↔ backend integration and data consistency

| Contract point | BE behaviour | FE behaviour | Consistent? |
|---|---|---|---|
| Response envelope | `{success,data}` / `{hasError,message,errors}` | `api.ts` reads `data.message` on error; `errors[]` (field-level) is **ignored** | 🟡 Field errors never shown |
| Auth token | Body/JSON on login; accepts Bearer, raw header, or `body.token` | Bearer from `localStorage` | 🟡 BE is too permissive |
| Token expiry | 401 after 24h | No handling; state says logged in | ❌ BUG-04 |
| Role names | `STUDENT/INSTRUCTOR/ADMIN/MODERATOR/SUPPORT` | Mapped to `student/teacher/admin`; MODERATOR and SUPPORT become `teacher`; type includes an unused `parent` | 🟡 Lossy mapping |
| `EnrollmentStatus` | `PENDING, ACTIVE, COMPLETED, DROPPED, EXPIRED, REFUNDED` | `ACTIVE, COMPLETED, CANCELLED, SUSPENDED` | ❌ Drift |
| `ContentType` | 5 values | 5 values in type; editor offers 2; player handles 1 | ❌ BUG-02 |
| Ordering | `order` field, no `orderBy` | Renders array order; sends `order: 0` for sections | ❌ BUG-01 |
| Money | `Decimal(10,2)` serialised as string | `price: string`, `Number(...)`, `₹` hard-coded regardless of `currency` | 🟡 Currency ignored |
| Pagination | `{ total, pages, page, limit }` | Used correctly | ✅ |
| Enrollment gate | Enforced on progress endpoints | Player also checks client-side; **content itself is public** | ❌ SEC-02 |
| Course edits | `PUT` course/section/lesson available | Not wired (`useUpdateCourse` unused) | 🟡 |
| Progress cache | Server recompute on completion | Optimistic `setQueryData` from response | ✅ (but stale % server-side, BUG-05) |
| Duration / lecture counts | `Course.duration` typed by instructor; `totalLectures` only set by seed | FE computes lessons from sections and shows `course.duration` | 🟡 Two sources of truth |

**Recommendation:** generate an OpenAPI document from the Zod schemas (e.g. `@asteasolutions/zod-to-openapi`) and a typed client for the FE (e.g. `openapi-typescript` + `openapi-fetch`). That removes the hand-copied types and catches drift in CI.

## 4. Dependencies between frontend and backend work

| FE change | Requires BE change first |
|---|---|
| Remove token from `localStorage` (cookie session) | Cookie issuance, refresh/logout endpoints, CSRF strategy, same-site API routing (ARC-04) |
| Hide locked lesson content in the player | API returns `content` only to enrolled users, owners or admins, or for `isFree` lessons (SEC-02) |
| Course/section/lesson edit UI | Already available (no BE change) |
| Proper sort in curriculum | BE `orderBy` on sections/lessons, plus a reorder endpoint (optional) |
| Document lessons | Allowed URL schemes/hosts per `ContentType` on the BE (SEC-01) |
| Settings/profile, change password | `/api/users/me` GET/PATCH, `/api/auth/password` |
| Show field-level validation errors | None (already returned) |
| Admin console | Admin endpoints + audit log |
| Payments UI | Orders, Razorpay integration, webhooks |

## 5. Tenant isolation readiness

CLAUDE.md requires multi-tenancy with strict isolation. **Readiness today: 0 / 5.** Nothing exists to build on, but nothing actively blocks it either.

| Requirement (CLAUDE.md §3) | Current state | Evidence | Gap |
|---|---|---|---|
| Tenant context validated on the backend | No tenant concept | No `Organization` or `tenantId` in `schema.prisma` | Org model, membership lookup middleware |
| Tenant IDs from the client never trusted | N/A today. Note that the API already reads IDs straight from params, and authorises only by role/ownership. | `course.controller.ts:189`, etc. | Context must come from verified membership, not params or body |
| Tenant ownership enforced in data access | Controllers call `prisma.*` directly | All controllers | A single tenant-scoped data-access path (Prisma extension) plus RLS |
| No cross-tenant exposure | Global catalog by design; `getCourses` lists everything published | `course.controller.ts:122` | Marketplace vs. org-private visibility rules |
| Multiple organisational memberships | One `role` per user | `schema.prisma:71` | `Membership` table; active-org switcher |
| Platform vs. organisation permissions separated | One enum mixes them (`ADMIN` platform-wide, `INSTRUCTOR` marketplace) | `schema.prisma:630` | `platformRole` + `orgRole` |
| Isolation tested explicitly | No tenant tests | `tests/*` | Cross-tenant test matrix in CI |

**Assets that help:**
- Ownership checks are already centralised per resource type, so they extend naturally to tenant checks.
- The integration-test harness (real Postgres, truncate per file) is exactly what tenant-isolation tests need.
- PostgreSQL supports RLS, and Prisma can set `SET LOCAL` per transaction.

**Risks if tenancy is retro-fitted late:**
- Every new module written without tenant context will need rework.
- The tenancy foundation must therefore land **before** the service-layer extraction (roadmap item 2.8 ahead of 2.1).
- Unique keys (`Course.slug`, `Tag.slug`) are global today and will need tenant-aware variants.
- Today's public catalog semantics must be preserved as the "marketplace" (`organizationId = null`), so existing behaviour doesn't change.

The target design is in `RECOMMENDED_ARCHITECTURE.md` §5a.
