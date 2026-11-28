# Technical Debt

Audit date 2026-11-28 · backend `4e28df2` · frontend `032de1e`

Debt is rated on **interest**, meaning how much it slows or endangers work while it stays unpaid, and on **principal**, meaning the effort to pay it down (S ≤ 1 day, M ≤ 1 week, L ≤ 3 weeks, XL > 3 weeks).

## 1. Debt register

| ID | Item | Location | Interest | Principal | Pay down |
|---|---|---|---|---|---|
| TD-01 | **Unreachable FE code (~2.3k lines).** The `MyCourse` tab family (`HomeTab`, `InProgressTab`, `CompletedTab`, `UpcomingTab`) and `Assignments`, `CourseSection`, `DeadlineSection`, `ProgressCard`, `ResourceSection`, `Schedule`, `WelcomeBanner`, `parent.dashboard` are not routed or imported. The UI primitives `bento-grid`, `table`, `collapsible` and `alert` are never imported. `apple-cards-carousel`, `pagination` and `tabs` are imported only by that dead code. | FE `src/pages/dashboard/components/*`, `src/components/ui/*` | **High**. It looks like features to new developers and to auditors, adds lint noise (1 of 9 warnings), and drags `framer-motion` into the bundle | S | Delete, or move to a `design-explorations/` branch |
| TD-02 | **Dual lifecycle state.** `Course.published` (used) plus `Course.status` (never updated). `Section.isPublished` and `SubSection.isPublished` are never read. `totalLectures` is only set by the seed. `Course.duration` is entered by hand, separately from lesson durations. | BE `prisma/schema.prisma:27-31,145,165` | **High**. Blocks the review/archive workflow and makes numbers inconsistent | M | Make `status` the source of truth, derive `published`, then drop it later. Compute totals in the service layer. |
| TD-03 | **Missing FK indexes.** `Course.instructorId`, `Section.courseId`, `SubSection.sectionId`, `Enrollment.courseId`, `CourseProgress.courseId`, `RatingAndReview.courseId`, `LoginHistory.userId`, `Notification.userId` | BE `schema.prisma` | Medium (grows with data) | S | One additive migration; `CREATE INDEX CONCURRENTLY` in prod |
| TD-04 | **Legacy progress structures.** `CourseProgress.subSectionId` and the `_CompletedSections` M2M are unused but force manual null-out code before deletes | BE `schema.prisma:309-312`; `section.controller.ts:99-110`; `subsection.controller.ts:100-109` | Medium | S | Drop the columns and table in a migration, then simplify the delete handlers |
| TD-05 | **Speculative schema (~21 unused models).** Quiz, Question, QuizAttempt, Assignment, AssignmentSubmission, Certificate, Discussion, DiscussionReply, DiscussionTag, Note, Resource, Achievement, Notification, CourseAnalytics, SupportTicket, TicketResponse, DeviceToken, CourseResource, CourseAnnouncement, Bookmark, Profile. Several are under-specified (`Bookmark` has no target; `Assignment.User` relation is ambiguous; `OTPType` enum unused). | BE `schema.prisma` | Medium. A migration surface with no behaviour | M | Keep, but treat each model as a draft and redesign it when the feature is built. Don't build on it blindly. |
| TD-06 | **No referential delete policy.** Most relations have the default (`Restrict`). Deleting a user or course is impossible without manual cascades, and there are no deletion endpoints. | BE `schema.prisma` | Medium. Blocks GDPR/DPDP erasure | M | Decide soft delete vs. cascade per entity, then migrate |
| TD-07 | **Dependency hygiene.** `@types/react@19` with `react@18`. `@types/react-router-dom@5` with RR 6 (RR 6 ships its own types). Both `radix-ui` (meta) and 11 individual `@radix-ui/*`. Both `react-router` and `react-router-dom`. Deprecated `@shadcn/ui@0.0.4` dev dependency. Build tools (`tailwindcss`, `@tailwindcss/vite`) in `dependencies`. Prisma 6.2 (6.19 available). Plus 16 audit advisories (SEC-10). | FE/BE `package.json` | **High**. Type mismatches and security exposure | S–M | Align types, de-duplicate Radix, run `npm audit fix`, add Dependabot |
| TD-08 | **No service layer.** Controllers mix HTTP, validation, authorization and persistence. Multi-step writes aren't transactional (`progress.controller.ts:79-113`). Ownership checks are duplicated in three places. | BE `src/controllers/*` | **High**. Payments and webhooks will need to reuse enrollment logic | M–L | Extract `services/` incrementally, one module at a time (see docs/audit/RECOMMENDED_ARCHITECTURE.md) |
| TD-09 | **Two FE HTTP clients.** `use-auth.ts` uses raw `fetch` and `lib/api.ts` is a wrapper. Two `API_URL` constants. `api.ts` assumes a JSON body and ignores field errors. | FE | Medium | S | Single client with 401 handling, JSON guard, typed errors |
| TD-10 | **No shared API contract.** Types are copied by hand (`FE src/types/course.ts`), and drift already exists (BUG-12). API docs are hand-written in two repos. | FE/BE | **High** as the API grows | M | Zod → OpenAPI → generated FE client; CI diff check |
| TD-11 | **No API versioning.** Everything is under `/api/*`. | BE `src/app.ts:43-48` | Medium | S | Mount the same routers at `/api/v1`, keep `/api` as an alias during migration |
| TD-12 | **Legacy Vercel config.** FE `vercel.json` uses the deprecated `builds` and `routes` syntax and includes leftover `/_next` routes from an earlier Next.js attempt. | FE `vercel.json` | Low | S | Switch to `rewrites` and `headers` (needed for SEC-11 anyway) |
| TD-13 | **Toolchain gaps.** The BE `dev` script has no watch, although the README says "with reload". The seed runs with `ts-node` in the production build. There is no `engines` field. | BE `package.json` | Low | S | `tsx watch`; run the seed outside the build; set `engines.node` |
| TD-14 | **No route-level code splitting.** Everything ships in a 430 KB main chunk. | FE `src/routes/index.tsx` | Medium (mobile users) | S | `React.lazy` per page; drop `framer-motion` after TD-01 |
| TD-15 | **Docs out of sync with code.** FE `docs/ARCHITECTURE.md` Security Notes overstate controls. `docs/PRD.md` "Definition of Done" requires error and loading states that some pages lack. The README feature list describes behaviour that is partial. | FE `docs/*` | Medium. It misleads stakeholders | S | Update after Phase 0. Link to this audit. |
| TD-16 | **Inconsistent error transport in auth.** The `authenticate` catch turns every error, DB outages included, into 401 "Invalid token". | BE `middlewares/auth.ts:52-54` | Medium. Outages look like auth bugs | S | Rethrow non-JWT errors |
| TD-17 | **Toggle-style publish endpoint** | BE `course.controller.ts:206` | Low | S | `PUT /publish` + `PUT /unpublish`, or `PATCH { status }` |
| TD-18 | **Hard-coded currency symbol** (`₹`) while `currency` is a field | FE `CourseDetail.tsx:631`, `CourseListing.tsx:69` | Low | S | `Intl.NumberFormat(locale, { style: 'currency', currency })` |
| TD-19 | **Lint warnings left in** (9), including hook-dependency warnings in the player | FE | Low | S | Fix and make warnings fail CI (`--max-warnings 0`) |
| TD-21 | **BE type-check excludes tests and seed.** `tsconfig.json` `include: ["src"]`, so CI `tsc --noEmit` never checks `tests/` or `prisma/seed.ts`. | BE `tsconfig.json` | Low | S | Add a `tsconfig.test.json` or widen `include` for `--noEmit` |
| TD-22 | **Process docs don't match practice.** CONTRIBUTING requires GPG-signed commits and tests per change. Most commits are unsigned, and the FE has no tests. commitlint is configured, but no hook enforces it. | FE `CONTRIBUTING.md`, `.commitlintrc.json` | Low | S | Make the rules true (CI checks) or drop them |
| TD-23 | **No tenant dimension in any model or query.** Global unique slugs and a single role per user. | BE `schema.prisma` | **High** (CLAUDE.md requires multi-tenancy) | L | Tenancy foundation before module extraction (roadmap 2.8) |
| TD-20 | **Tests cover only the happy core.** No tests for section/lesson update and delete, publish validation, pagination, query validation, or the ban path. FE has none. | BE `tests/*` | **High** | M | See the roadmap testing track |

## 2. Debt by theme

| Theme | Items | Share of interest |
|---|---|---|
| Contract and consistency | TD-02, TD-09, TD-10, TD-18, BUG-12 | ~30% |
| Code organisation | TD-01, TD-08, TD-14 | ~25% |
| Data model | TD-03, TD-04, TD-05, TD-06 | ~20% |
| Tooling and dependencies | TD-07, TD-12, TD-13, TD-19 | ~15% |
| Tests and docs | TD-15, TD-20 | ~10% |

## 3. What not to "fix"
- **Express → NestJS/Fastify migration.** Express is fine. Structure is what's missing, not the framework.
- **Prisma → another ORM.** Prisma is used idiomatically, and the problems are schema design, not tooling.
- **Rewriting the FE in Next.js.** The catalog could benefit from SSR for SEO later, but that's a product decision. Pre-rendering or `vite-plugin-ssr` are incremental options. Don't rewrite to pay down debt.
- **Microservices.** Nothing in the load profile or team size justifies them.
