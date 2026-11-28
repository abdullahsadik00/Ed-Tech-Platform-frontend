# Recommended Architecture

Audit date 2026-11-28 · backend `4e28df2` · frontend `032de1e`

## 1. Decision summary

| Decision | Recommendation | Rationale |
|---|---|---|
| Overall style | **Modular monolith** on the existing Express + Prisma + PostgreSQL stack | Small team; single product; current load is tiny; every scaling issue found is fixable in-process |
| Microservices | **No.** Revisit only if a module has a different scaling or availability profile *and* a dedicated team (video transcoding is the likely first candidate, and it should be bought rather than built) | Distributed systems cost (ops, consistency, tracing) far exceeds benefit here |
| Hosting | **Keep Vercel + Neon** for now. Add a same-site API route and managed Redis (Upstash). | Works, cheap, autoscaling. Containerise (Docker) only when you need long-running workers or a non-Vercel region. |
| Frontend | **Keep the React + Vite SPA.** Add pre-rendering for public catalog pages only if SEO matters. | Rewrite cost is unjustified |
| Auth | **Self-hosted sessions** (cookie + refresh rotation) now. Use an IdP broker (WorkOS/Auth0) only if SSO is needed for B2B. | Keeps control; low cost; meets the threat model |
| Async work | **Postgres-backed job queue** (`pg-boss`), or QStash if staying fully serverless | No new datastore needed; transactional enqueue |
| Media | **Buy**: video provider (Mux / Cloudflare Stream / Bunny) plus object storage (S3 or R2) with signed URLs | Protects paid content; avoids building a transcoding pipeline |
| Payments | **Razorpay**, webhook-driven, idempotent | INR-first market; webhooks are the source of truth |
| Contract | **Zod as the single source** → OpenAPI → generated FE client | Removes the drift already observed |
| Multi-tenancy | **Deferred** until B2B is confirmed. Then use a shared DB with `organizationId` and optional Postgres RLS. | Don't pay for it before it's needed. The design below leaves room. |

## 2. Target system view

```mermaid
flowchart TB
  subgraph Client
    SPA["React SPA<br/>generated typed client · TanStack Query<br/>no token in JS (httpOnly cookie)"]
  end

  subgraph Edge["Vercel (single site: app.example.com)"]
    CDN["Static + CDN<br/>CSP · HSTS · security headers"]
    RW["Rewrite /api/* → API"]
  end

  subgraph API["API (Vercel serverless → container later)"]
    MW["Middleware: request-id · pino · helmet · CORS · rate-limit (Redis) · auth(session) · validate(zod)"]
    subgraph Modules
      ID["identity<br/>auth · sessions · users · roles"]
      CAT["catalog<br/>public course read models"]
      AUTH["authoring<br/>courses · curriculum · review"]
      LRN["learning<br/>enrollment · progress · completion"]
      COM["commerce<br/>orders · payments · refunds"]
      ASM["assessment<br/>quizzes · grading · certificates"]
      NTF["comms<br/>email · in-app notifications"]
      ADM["admin<br/>moderation · audit viewer"]
    end
    POL["policy: can(user, action, resource)"]
    AUD["audit: append-only AuditLog"]
  end

  subgraph Data
    PG[("PostgreSQL (Neon)<br/>PITR + nightly dump")]
    RDS[("Redis (Upstash)<br/>rate limits · short cache")]
    OBJ[("Object storage (S3/R2)<br/>signed uploads/downloads")]
  end

  subgraph Async
    Q["Job queue (pg-boss / QStash)<br/>email · webhooks · recompute · rollups"]
  end

  subgraph External
    VID["Video provider<br/>signed playback"]
    PAY["Razorpay<br/>orders + webhooks"]
    MAIL["Email provider"]
    OBS["Sentry · log drain · uptime"]
  end

  SPA --> CDN
  SPA --> RW --> MW --> Modules
  Modules --> POL
  Modules --> AUD --> PG
  Modules --> PG
  MW --> RDS
  AUTH --> OBJ
  LRN --> VID
  COM <--> PAY
  Modules --> Q --> MAIL
  Q --> PG
  API --> OBS
  SPA --> OBS
```

## 3. Backend structure (incremental target)

Today the layout is `routes/ → controllers/` with Prisma inline. The target is feature modules, migrated **one module per PR** with behaviour unchanged and existing tests green:

```
src/
  app.ts                     # composition: middleware + mount /api/v1 (and /api alias)
  config/                    # env schema (zod) – fail fast, secret length checks
  lib/
    prisma.ts  logger.ts  errors.ts  http.ts (validate(), asyncHandler)
    policy.ts                # can(user, action, resource)
    audit.ts                 # audit.record(actor, action, entity, before, after)
  modules/
    identity/  { routes, controller, service, schemas, dto, sessions.repo }
    catalog/   { routes, controller, service, dto }          # read-only, cacheable
    authoring/ { routes, controller, service, schemas, dto }
    learning/  { routes, controller, service, schemas, dto }
    commerce/  { routes, webhooks, service, schemas }        # when payments start
    admin/     { routes, controller, service }
  jobs/                      # queue workers (email, webhooks, rollups)
```

**Rules:**
1. **Controllers** parse (via `validate()`), call one service method, and map the result to a DTO. They contain no Prisma calls.
2. **Services** own business rules, authorization (`can()`), transactions and audit records. Services may call other modules' **services**, but never another module's tables directly.
3. **DTOs** are the only shapes that leave the API. Raw Prisma rows are never returned (prevents SEC-02-class leaks).
4. **Errors** are typed (`NotFound`, `Forbidden`, `Conflict`, `PaymentRequired`) with stable `code`s, and Prisma errors are mapped centrally.
5. **IDs** are validated as positive integers at the edge. Consider exposing slugs or UUIDs publicly later.

### Example: enrollment after this change

```mermaid
sequenceDiagram
  participant FE as SPA
  participant C as learning.controller
  participant S as learning.service
  participant P as policy
  participant DB as Postgres
  participant A as audit
  FE->>C: POST /api/v1/courses/42/enroll
  C->>C: validate params (zod)
  C->>S: enroll(user, 42)
  S->>DB: load course (status, price)
  S->>P: can(user, 'course:enroll', course)
  alt price > 0
    S-->>C: PaymentRequired(code=PAYMENT_REQUIRED)
  else free
    S->>DB: $transaction(create enrollment, upsert progress)
    S->>A: record(user, 'enrollment.create', 42)
    S-->>C: Enrollment
  end
  C-->>FE: 201 { success, data: EnrollmentDTO }
```

The Razorpay webhook handler later calls the **same** `learning.service.enroll()` inside its idempotent processing, so there is no duplicated logic.

## 4. Identity & session design

```mermaid
sequenceDiagram
  participant B as Browser
  participant API
  participant DB
  B->>API: POST /api/v1/auth/login {email,password}
  API->>DB: verify (bcrypt/argon2), check isActive && !isBanned
  API->>DB: insert Session(hash(refresh), ua, ip, expiresAt)
  API-->>B: Set-Cookie access=JWT(15m) HttpOnly Secure SameSite=Lax<br/>Set-Cookie refresh=opaque(30d) HttpOnly Secure SameSite=Strict Path=/api/v1/auth
  B->>API: GET /api/v1/... (cookie)
  API->>API: verify JWT (HS256 pinned, tokenVersion)
  Note over B,API: access expires
  B->>API: POST /auth/refresh (refresh cookie)
  API->>DB: rotate: revoke old, issue new (reuse ⇒ revoke family)
  B->>API: POST /auth/logout
  API->>DB: revoke session; clear cookies
```

- **Prerequisite:** the API must be same-site with the SPA (Vercel rewrite or `app.`/`api.` on one domain). Two `*.vercel.app` hosts are cross-site.
- **CSRF:** SameSite cookies, plus an `Origin` allowlist check on state-changing requests.
- **Roles → permissions:** keep the `Role` enum and map roles to permission sets in code (`policy.ts`). Move to DB-backed permissions only if customers need custom roles.

## 5. Data architecture

| Concern | Target |
|---|---|
| Lifecycle | `Course.status` is the single state machine: `DRAFT → REVIEW → PUBLISHED → ARCHIVED`, plus `SUSPENDED` (admin). Learners keep access to `ARCHIVED` courses they're enrolled in. |
| Progress | `SubSectionProgress` is the source of truth. `%` and `completedAt` are derived in the service, and recomputed when the curriculum changes. |
| Ordering | Integer `order` with per-parent uniqueness. Reorder in one transaction. |
| Indexes | Every FK. `pg_trgm` or FTS for search. Composite `(status, featured)` for the catalog. |
| Deletion | Soft delete for courses (`archivedAt`). Hard delete plus anonymisation for user erasure requests. Explicit `onDelete` per relation. |
| Audit | `AuditLog(id, actorId, action, entityType, entityId, before jsonb, after jsonb, ip, userAgent, createdAt)`. Append-only, with a retention policy. |
| Money | `Decimal(10,2)` plus ISO currency. Orders and payments are immutable, and refunds are separate rows. |
| Multi-tenancy (if adopted) | `Organization`, `Membership(userId, orgId, role)`, and `organizationId` on tenant-owned tables. A Prisma extension injects the tenant filter. Optionally add Postgres RLS as a second line of defence. |
| Backups | Provider PITR (confirm retention ≥ 7 days), a nightly `pg_dump` to separate storage, and a quarterly restore drill. Target RPO ≤ 1h, RTO ≤ 4h. |
| Environments | A Neon branch per preview deployment. A separate demo database, so the seed never touches prod. |

## 6. Frontend structure (incremental target)

```
src/
  app/            # providers, router (lazy routes), error boundaries
  api/            # generated client + query hooks (one place)
  features/
    auth/ catalog/ course-detail/ player/ authoring/ dashboard/ settings/ admin/
  components/ui/  # shadcn primitives (prune unused)
  lib/            # formatters (Intl currency/date), url-safety (allowlisted embeds)
```

- **Auth state:** the server is authoritative. On load, `GET /auth/me` hydrates the user, and no token is stored client-side. A 401 from any query clears state and routes to `/login`.
- **Route guards:** `ProtectedRoute allowedRoles=[…]` on `/teacher/*` and `/admin/*`.
- **Media safety:** a single `toSafeEmbed(url, type)` helper that returns `null` for anything not on the allowlist. It is unit-tested.
- **Performance:** `React.lazy` per feature, with `framer-motion` removed or lazy-loaded.
- **Quality gates:** Vitest + RTL + MSW unit tests, Playwright e2e on preview deployments, and axe checks.

## 7. Observability

| Signal | Tooling | Minimum content |
|---|---|---|
| Logs | `pino-http` → Vercel log drain (Axiom / Better Stack / Datadog) | `requestId`, `userId`, route, status, latency. Redact auth headers, cookies, passwords and tokens. |
| Errors | Sentry (FE + BE) | Release and commit SHA, user ID (not email), breadcrumbs |
| Uptime | Better Stack / UptimeRobot | `/api/ready` checks the DB; SPA root |
| Metrics (later) | OpenTelemetry → provider | p95 latency per route, error rate, DB time, queue depth |
| Business events | `AuditLog` + daily rollups | Signups, enrollments, completions, revenue |
| Alerts | On-call channel | 5xx rate > 2% for 5 min, ready check failing, auth failure spike, webhook failure |

## 8. Migration path (no big bang)

| Step | Change | Risk control |
|---|---|---|
| 1 | Phase 0 fixes inside the current structure | Integration tests per fix |
| 2 | Add `lib/` (errors, validate, logger, policy, audit) and use it in **new** code | No behaviour change |
| 3 | Move `learning` (enrollment + progress) into `modules/learning` | Existing tests must pass unchanged |
| 4 | Move `authoring`, then `catalog` (introduce DTOs; fixes SEC-02 structurally) | Snapshot tests on DTO shapes |
| 5 | Move `identity` with the session rework | Feature flag: old Bearer path accepted for one release |
| 6 | Mount `/api/v1`, publish OpenAPI, generate the FE client | `/api` alias kept, then deprecated |
| 7 | Add the queue, email and commerce modules | Webhook idempotency tests |
| 8 | Containerise the API (optional), only if long-running workers or a regional deploy are required | Same image runs locally, in CI and in prod |

Each step can ship independently and be rolled back. None of them requires a freeze on product work.
