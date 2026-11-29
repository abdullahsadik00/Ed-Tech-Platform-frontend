# Technology Stack: Discovered and Evidenced

Audit date 2026-11-28 · backend `4e28df2` · frontend `032de1e` · read-only assessment
**BE** = `Ed-Tech-Platform-backend`, **FE** = `Ed-Tech-Platform-frontend`. Versions are those **installed from the lockfile** (`npm ci`), not the ranges in `package.json`.

## 1. Stack summary

| Concern | Finding | Evidence |
|---|---|---|
| **Frontend framework** | React **18.3.1** SPA, built with Vite **6.2.5** | FE `package.json` (`react ^18.2.0`, `vite ^6.2.0`), `vite.config.ts`, `index.html`, `src/main.tsx` |
| **Backend framework** | Express **4.21.0** on Node.js (CI: 20.x; FE CI also 22.x) | BE `package.json`, `src/app.ts`, `.github/workflows/ci.yml` |
| **Languages** | TypeScript **5.7.3** in both repos with `strict: true`. SQL only in generated Prisma migrations. CSS via Tailwind. | BE `tsconfig.json` (CommonJS, ES2016 target); FE `tsconfig.app.json` (ESNext, bundler resolution) |
| **Database** | PostgreSQL (CI: `postgres:16`; prod: Neon, inferred from README and the pooled/unpooled URLs) | BE `prisma/schema.prisma:9-14`, `.github/workflows/ci.yml:9`, `README.md` "Deployment" |
| **ORM** | Prisma **6.2.1** (`prisma-client-js`, binary target `rhel-openssl-3.0.x` for Vercel). 3 migrations, 37 models. | BE `prisma/schema.prisma`, `prisma/migrations/*`, `package.json` `postinstall: prisma generate` |
| **Authentication** | Email + password. `bcryptjs` **2.4.3** (cost 10). `jsonwebtoken` **9.0.2** HS256, 24h, payload `{ userId }`. Returned in the JSON body and sent as `Authorization: Bearer`. No refresh, cookie, OAuth/SSO or MFA. | BE `src/controllers/auth.controller.ts:33,49-53`, `src/middlewares/auth.ts`; FE `src/hooks/use-auth.ts`, `src/lib/api.ts` |
| **Authorization** | Role enum (`ADMIN, INSTRUCTOR, STUDENT, MODERATOR, SUPPORT`), `requireRole()` middleware, per-resource ownership checks in controllers | BE `src/middlewares/auth.ts:83`, `schema.prisma:630`, `section.controller.ts:16`, `subsection.controller.ts:23` |
| **State management (FE)** | Server state: TanStack Query **5.71.10** with key factories. Client/auth state: Zustand **5.0.3** with `persist` (localStorage key `auth-storage`). Forms: react-hook-form **7.80.0** + Zod **3.25.76**. | FE `src/App.tsx`, `src/hooks/queries/*`, `src/hooks/use-auth.ts:56`, `src/pages/instructor/CreateCourse.tsx:28` |
| **Routing (FE)** | React Router **6.30.4** (`createBrowserRouter`), one route tree | FE `src/routes/index.tsx`, `src/App.tsx` |
| **UI / design system** | Tailwind CSS **4.1.3** + shadcn/ui (new-york style) on Radix primitives (`radix-ui` 1.6.0 + individual `@radix-ui/*`). Icons: lucide-react and @tabler/icons-react. Toasts: sonner 2.0.7. Animation: framer-motion 12.41. | FE `components.json`, `src/components/ui/*`, `package.json` |
| **API architecture** | REST/JSON under `/api/*` (no version prefix). Envelope `{success,data}` / `{hasError,message,errors}`. Zod body validation. No OpenAPI. Hand-written docs. | BE `src/app.ts:43-48`, `src/middlewares/errorHandler.ts`, `docs/API.md` |
| **Validation** | Zod **3.23.8** (BE) on request bodies only. Query and path params are unvalidated. | BE `src/controllers/*` |
| **Security middleware** | helmet **8.0.0**, cors **2.8.5** (origin allowlist from `CLIENT_URL`), express-rate-limit **7.5.0** (in-memory, 200/15 min) | BE `src/app.ts:16-37` |
| **File & media storage** | **None.** No upload endpoint, storage SDK or multipart parser. Lessons, thumbnails and previews are external URLs (YouTube or arbitrary). | BE `package.json` (no `multer`, `aws-sdk`, `cloudinary`…); FE `src/pages/learn/CoursePlayer.tsx:23` |
| **External integrations** | **None at runtime** besides YouTube iframe embeds and arbitrary image/video URLs. No payment, email, SMS, analytics or error-tracking SDKs. | Both `package.json` (no such dependencies) |
| **Background processing** | **None** (no queue, cron or worker) | — |
| **Caching** | Client-side TanStack Query cache only. No server cache, Redis or HTTP cache headers. | BE `src/app.ts`; FE `src/App.tsx:6` (default `QueryClient`) |
| **Deployment** | Vercel: FE via `@vercel/static-build` (legacy `builds` config) with SPA fallback. BE as a serverless function exporting the Express app (`VERCEL` env check). Build: `prisma migrate deploy && prisma db seed && tsc`. | FE `vercel.json`; BE `src/index.ts:12-18`, `package.json:12`, `README.md` |
| **Environment config** | BE: `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `JWT_SECRET`, `CLIENT_URL`, `PORT`, `NODE_ENV` (fail-fast on the first and third). FE: `VITE_API_URL`. | BE `.env.example`, `src/index.ts:5-10`; FE `src/lib/api.ts:1`, `src/hooks/use-auth.ts:30` |
| **CI/CD** | GitHub Actions on every push and PR. BE: `npm ci` → `tsc --noEmit` → `vitest` against a Postgres 16 service. FE: matrix Node 20/22 `npm ci` → `eslint` → `tsc -b && vite build`, plus `npm audit --audit-level=critical --omit=dev`. CD is implicit through Vercel Git integration (not in repo). | BE `.github/workflows/ci.yml`; FE `.github/workflows/ci.yml` |
| **Testing frameworks** | BE: Vitest **2.1.9** + Supertest **7.0.0**, integration only, real Postgres, serial files. FE: **none** (no test runner installed). | BE `vitest.config.ts`, `tests/*`; FE `package.json` (no test script) |
| **Code quality tooling** | ESLint 9.24 flat config (typescript-eslint, react-hooks, react-refresh) on FE only. commitlint (conventional) config on FE, but no hook installs it. No Prettier, no BE linter. | FE `eslint.config.js`, `.commitlintrc.json` |
| **Observability** | `console.error` on 5xx; `/api/health` liveness. Nothing else. | BE `src/middlewares/errorHandler.ts:30`, `src/app.ts:39` |
| **Seed / demo data** | `ts-node prisma/seed.ts`: 2 demo users, 3 courses, YouTube lessons. Runs on every production build. | BE `prisma/seed.ts`, `package.json:12,43-45` |

## 2. Observations about the stack

- **Mainstream and appropriate.** Nothing exotic or abandoned. A small team can maintain it, and it can grow into the target architecture without a framework change.
- **Version drift.** Prisma 6.2 → 6.19, Express 4.21 → 4.22, and Zod differs between FE (3.25) and BE (3.23). `@types/react@19` with React 18. `@types/react-router-dom@5` with RR 6. See `TECHNICAL_DEBT.md` TD-07.
- **Advisories.** 8 production advisories per repo. See `SECURITY_AUDIT.md` SEC-10.
- **Type-check coverage gap (BE).** `tsconfig.json` includes only `src/`, so `tests/` and `prisma/seed.ts` are not type-checked by CI's `tsc --noEmit` (Vitest strips types without checking).
- **Process claims vs. practice.** FE `CONTRIBUTING.md` requires GPG-signed commits and tests for every change. 49 of 57 commits are unsigned, and the FE has no tests.

## 3. Inspection coverage inventory

The repositories are small enough to inspect completely. Status of each area:

| Area | Files | Coverage | Method |
|---|---|---|---|
| BE application source | `src/**` (22 files, 1,286 lines) | **100% read** | Line-by-line |
| BE schema & migrations | `schema.prisma`, 3 migrations | **100% read** (init migration: tables and indexes section) | Read + applied to a fresh DB |
| BE seed | `prisma/seed.ts` | 100% read | Read |
| BE tests & CI | `tests/*`, `vitest.config.ts`, `ci.yml` | 100% read, **executed** (22/22 pass) | Executed |
| BE docs | `README.md`, `docs/API.md` | README fully read; API.md structure and enrollment section read | Read |
| FE application source (pages, hooks, routes, lib, types) | 50 files | **100% read** for routed pages, hooks, routes, lib, types. Unrouted mock components were scanned for imports, API calls and handlers, not read line by line. | Read + grep |
| FE UI primitives | `src/components/ui/*` (29 files, 3,317 lines) | Import-usage scan; standard shadcn code was not reviewed line by line | Grep |
| FE config & CI | `package.json`, `vite.config.ts`, `vercel.json`, tsconfigs, eslint, commitlint, components.json, `ci.yml` | 100% read; lint and build **executed** | Executed |
| FE docs | README, `docs/ARCHITECTURE.md`, `PRD.md`, `FLOW.md`, `SETUP.md`, CONTRIBUTING | Headings plus security notes and scope sections read | Read |
| Git history | both repos | Commit log and secret-pattern scan of all diffs | Scripted |
| Runtime behaviour | API + built SPA | 30-check API probe on a disposable DB; headless-browser XSS check | Executed |

**Not inspectable from the repos (and therefore not scored as present):**
- Vercel project settings (env vars, domains, protection, log drains).
- Neon settings (PITR retention, branches, IP allowlist).
- GitHub settings (branch protection, required checks, secret scanning).
- The live production database contents.
