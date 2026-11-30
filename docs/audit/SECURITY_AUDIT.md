# Security Audit

Audit date 2026-11-28 · backend `4e28df2` · frontend `032de1e`

> **Handling note.** This document contains no secrets. Proof-of-concept payloads are described only as far as needed to reproduce and fix each issue. The demo credentials are already public in the READMEs and on the login page, so they are not repeated here.

**Verification legend:** ✅ **Verified**: reproduced against the running app or read unambiguously in code. 🔶 **Potential**: a design risk, not exploited.

---

## 1. Findings register

| ID | Title | Severity | CVSS-ish | Status |
|---|---|---|---|---|
| SEC-01 | Stored XSS via lesson URL leads to session theft | **Critical** | 9.0 | ✅ browser-verified |
| SEC-02 | Premium lesson content exposed to unauthenticated users | **High** (Critical once payments ship) | 7.5 | ✅ |
| SEC-03 | Bearer JWT in `localStorage`; no revocation, refresh or logout | High | 7.1 | ✅ |
| SEC-04 | Bans and deactivation not enforced | High | 7.1 | ✅ |
| SEC-05 | Unvetted instructor self-signup plus self-assignable `featured` | High | 6.5 | ✅ |
| SEC-10 | Vulnerable dependencies in production paths | High | 7.5 | ✅ |
| SEC-12 | Demo seed runs in production deploys; public privileged demo account | High | 6.5 | ✅ |
| SEC-07 | Weak brute-force protection; failed logins not audited | Medium-High | 6.0 | ✅ |
| SEC-09 | Unvalidated query/path params cause 500s; unbounded page size | Medium | 5.3 | ✅ |
| SEC-11 | No CSP or security headers on the SPA | Medium | 5.0 | ✅ |
| SEC-13 | No audit trail or security logging | Medium | — | ✅ |
| SEC-06 | Over-permissive token extraction (body, raw header) | Medium | 4.3 | ✅ |
| SEC-08 | Account enumeration (signup message, login timing) | Medium | 4.3 | ✅ / 🔶 timing |
| SEC-16 | Untrusted media URLs (iframe without sandbox, arbitrary `<img>/<video>` hosts) | Medium | 4.0 | ✅ |
| SEC-17 | Privacy gaps (retention, DSAR, consent, PII collection UI) | Medium | — | ✅ |
| SEC-18 | No email verification, password reset or MFA; 6-char minimum password | Medium | — | ✅ |
| SEC-14 | FE routes not role-guarded (UI only; API enforces) | Low | 2.0 | ✅ |
| SEC-15 | FE `.gitignore` doesn't exclude `.env` | Low | — | ✅ |
| SEC-19 | `JWT_SECRET` strength not validated; HS256 algorithm not pinned at verify | Low | — | 🔶 |
| SEC-20 | No tenant isolation model. All users, courses and enrollments share one namespace. Any future org feature built without one would expose data across customers. | High (for B2B) | — | ✅ design gap |

### SEC-01: Stored XSS via lesson URL leads to session theft (Critical)
- **Where.** BE `src/controllers/subsection.controller.ts:15` (`content: z.string().min(1)`). FE `src/pages/learn/CoursePlayer.tsx:23-50` (`getVideoSrc`, `<iframe src={src}>`).
- **What.** Any string is accepted as lesson content. The player routes anything whose text *contains* `youtube.com` or `youtu.be` to an iframe. URLs that aren't `/watch` or `youtu.be/` go through unchanged. A `javascript:` URL in an iframe `src` runs in the embedding page's origin. React 18.3 (installed) warns about but does not block `javascript:` URLs.
- **Attack chain.** Self-register as INSTRUCTOR (SEC-05) → create a free course → add a lesson whose content is a `javascript:` URL ending in `//youtube.com` → publish → any student who opens the lesson runs the script. It reads `localStorage['auth-storage']` and gets the JWT (SEC-03).
- **Evidence.** The probe got `201 Created` for such a payload. A headless Chromium against the built SPA (API mocked) confirmed that the payload ran in the app origin and read the stored token.
- **Fix (defence in depth):**
  1. BE: validate `content` with `z.string().url()` and a scheme allowlist (`https:` only), plus a host allowlist per `ContentType` (YouTube/Vimeo/your video provider for VIDEO; your storage domain for DOCUMENT). Apply the same to `thumbnail`, `previewVideo`, `downloadUrl` and `previewUrl`.
  2. FE: parse with `new URL()`, require `protocol === 'https:'`, match the **hostname** exactly (not `includes`), build the embed URL from the extracted video ID, and never pass the raw string.
  3. Add `sandbox="allow-scripts allow-same-origin allow-presentation"` and `referrerpolicy="strict-origin-when-cross-origin"` to the iframe. `allow-same-origin` is safe here only because the src is a fixed third-party origin.
  4. Add a CSP on the SPA (SEC-11): `frame-src https://www.youtube-nocookie.com https://www.youtube.com; script-src 'self'; object-src 'none'; base-uri 'self'`.
  5. Scan existing rows for non-`https:` content and quarantine them. This is a one-off migration script.
  6. Move the token out of JS-readable storage (SEC-03). That limits the impact of any future XSS.

### SEC-02: Premium lesson content exposed (High → Critical)
- **Where.** BE `src/controllers/course.controller.ts:275` (`sections: { include: { subSections: true } }`).
- **What.** For any published course, anonymous callers receive every lesson's `content` (video/document URL), `downloadUrl` and `transcript`, even for `isFree: false` lessons in a paid course. The FE enrollment check in `CoursePlayer` is client-side only.
- **Evidence.** Probe: a paid course (₹999) with a non-free lesson returned the premium URL to an unauthenticated `GET`.
- **Fix.** Introduce a public DTO: curriculum outline (`id, title, duration, type, isFree, order`) for everyone. Return `content` only if the lesson `isFree`, the caller is enrolled (`status ACTIVE`/`COMPLETED`), or the caller is the owner/admin. Better still, add `GET /api/learn/:courseId/lessons/:id`, which returns a **short-lived signed playback URL** from the video provider. Make this a prerequisite for payments.

### SEC-03: Session design (High)
- **Where.** FE `src/hooks/use-auth.ts:56-115` (Zustand `persist` → `localStorage`), `src/lib/api.ts:3-12`. BE `auth.controller.ts:49-53,92-96`.
- **What.** Any script on the origin can steal a 24h bearer token. There is no refresh token, so the lifetime is a trade-off between UX and risk. There's no server-side session record, so tokens can't be revoked (logout, password change, ban). There's no logout endpoint, and the UI logout button exists only on `/unauthorized` (BUG-03).
- **Fix.** Short-lived access token (≤15 min) plus a rotating refresh token in an **httpOnly, Secure, SameSite=Lax** cookie, with a `Session` table (hashed refresh token, `userId`, UA, IP, `revokedAt`). Add `POST /auth/refresh`, `POST /auth/logout`, and `POST /auth/logout-all`. Serve the API same-site, either through a Vercel rewrite `/api/* → backend` or `app.` and `api.` subdomains of one domain, so the cookie is first-party (see ARC-04). For CSRF, use SameSite=Lax plus `Origin` header checks on state-changing routes. Include `tokenVersion` in the JWT so a single counter bump revokes everything.

### SEC-04: Bans and deactivation not enforced (High)
- **Where.** BE `auth.controller.ts:77-90` (login), `middlewares/auth.ts:42-46` (`select: { id, role }` only).
- **Evidence.** Probe: a user with `isBanned=true, isActive=false` logged in (200), and their existing token still worked (200).
- **Fix.** Reject at login and in `authenticate` (`isActive && !isBanned`). Bump `tokenVersion` on ban. Return a generic 401/403.

### SEC-05: Unvetted instructors & privileged fields (High). OWASP API3 (BOPLA) and API6 (sensitive business flows)
- **Where.** BE `auth.controller.ts:14` (`role: z.enum(['STUDENT','INSTRUCTOR'])`), `course.controller.ts:18-20` (`featured`, `isPrivate`, `allowGuestPreview` accepted from instructors), `updateCourse` reuses the same schema.
- **Evidence.** Probe: a fresh self-registered instructor created a course with `featured: true`.
- **Fix.** Sign up as STUDENT only, and add an "apply to teach" request that an admin approves. Remove `featured` from instructor-writable schemas (admin only). Route publishing through `REVIEW` for new instructors. Honour or drop `isPrivate` (it is currently ignored by the catalog).

### SEC-10: Vulnerable dependencies (High). OWASP A06
- **Evidence.** `npm audit --omit=dev` on both repos (2026-11-28):
  - **BE (8):** critical `proxy-addr` (IP spoofing; relevant because `trust proxy` is set). High: `express`/`body-parser` (DoS), `jws` (HMAC verification; used by `jsonwebtoken`), `path-to-regexp` (ReDoS), `zod` (memory exhaustion). Moderate: `qs`. Low: `cookie`.
  - **FE (8):** high `vite`, `rollup`, `postcss`, `nanoid`, `source-map-js`, `zod` (mostly build/dev-time). Moderate: `react-router`/`react-router-dom` open-redirect advisories (runtime).
- **Process gap.** FE CI uses `--audit-level=critical`, so all of the above pass. BE CI has no audit step. There's no Dependabot or Renovate.
- **Fix.** Run `npm audit fix` for the in-range upgrades (express 4.21.0 → 4.22.x, which brings patched `proxy-addr`, `path-to-regexp` and `body-parser`; jsonwebtoken 9.0.2 → 9.0.3 for `jws`; vite 6.2 → 6.4.x; react-router 6.30.4 → latest 6.30.x). Re-run `npm audit` to confirm each advisory's fixed range is met, then re-test. Plan Zod 3→4 separately (breaking). Set CI to `--audit-level=high`, add Dependabot with weekly grouped PRs, and enable GitHub secret scanning and push protection.

### SEC-12: Demo seed in production (High)
- **Where.** BE `package.json:12` (`vercel-build: prisma migrate deploy && prisma db seed && tsc`), `prisma/seed.ts:116-129`.
- **What.** Every production deploy deletes all enrollments, progress, sections and lessons of the demo instructor's courses and resets the demo account passwords. Those accounts are public, so anyone can log in as the demo instructor and edit or unpublish content until the next deploy.
- **Fix.** Seed only when `DEMO_MODE=true` (preview/demo environment). Keep demo and production as separate Neon databases or branches. Give the demo instructor read-only or limited rights, or reset the demo on a schedule.

### SEC-07: Brute force & auth abuse (Medium-High). OWASP A07, API4
- **Where.** BE `app.ts:33-37`.
- **What.** One global limiter (200 req / 15 min / IP) with an in-memory store. On Vercel that store is per instance and resets on cold start. There's no per-account throttle, lockout or CAPTCHA. `LoginHistory` records successes only (probe: 0 failure rows after a failed login).
- **Fix.** `POST /auth/login|signup|forgot`: 5–10 per 15 min per IP **and** per email, using a shared store (Upstash Redis or a Postgres table). Record failures with reason codes. Alert on spikes. Consider Cloudflare Turnstile after N failures.

### SEC-09: Input validation on reads (Medium). OWASP API4, API8
- **Evidence (probe):** `GET /api/courses?page=abc`, `?page=-5`, `?level=FOO`, `?tags=a,b`, `/api/courses/abc` and `/api/progress/abc/...` all return **500**. `?limit=100000` is accepted. A 200 KB JSON body returns 500 instead of 413.
- **Fix.** A Zod `validate({ params, query, body })` middleware: `z.coerce.number().int().positive()` for IDs, `limit.max(50)`, `level` as an enum. Map `PayloadTooLargeError` to 413 and Prisma `P2025`/`P2002` to 404/409.

### SEC-11: No CSP or security headers on the SPA (Medium). OWASP A05
- **Where.** FE `vercel.json` (no `headers`).
- **Fix.** Add `Content-Security-Policy` (see SEC-01), `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `frame-ancestors 'none'`. Start in `Content-Security-Policy-Report-Only` for a week.

### SEC-13: No audit trail or security logging (Medium). **Status 2026-11-29: closed on `feature/multi-tenancy`** (append-only audit log, structured request logs with redaction). OWASP A09; ISO 27001 A.8.15/A.8.16; SOC 2 CC7.2
- No request logging, request IDs, or record of who changed which course or role. Errors go to `console.error` only. No alerting.
- **Fix.** `pino-http` with request IDs and redaction (Authorization, password, token). Sentry on FE and BE. An append-only `AuditLog` table (`actorId, action, entity, entityId, before, after, ip, at`) written from the service layer for auth events, role changes, publish/unpublish, deletes, enrollments and payments.

### SEC-06: Token extraction too permissive (Medium)
- **Where.** BE `middlewares/auth.ts:28-31`. Accepts `req.cookies.token` (dead code: no cookie-parser), `req.body.token`, and a raw `Authorization` value without `Bearer`. Probe confirmed both the body and raw-header variants.
- **Fix.** Accept exactly one transport: Bearer now, cookie after SEC-03. Pin `algorithms: ['HS256']` in `jwt.verify`. Distinguish "no token" (401) from infrastructure errors (500). Today a DB outage shows up as "Invalid token".

### SEC-08: Account enumeration (Medium)
- Signup returns "Email already registered" (`auth.controller.ts:30`). Login skips bcrypt for unknown emails (`:80`), which creates a timing oracle (🔶 not measured).
- **Fix.** Generic signup response plus an email to the existing owner. Run a dummy `bcrypt.compare` on the unknown-user path.

### SEC-16: Untrusted media URLs (Medium)
- Thumbnails, preview and video URLs are arbitrary. They allow tracking pixels and mixed content, and the iframe has no `sandbox`. **Fix:** covered by the SEC-01 allowlist. Proxy or upload thumbnails to your own storage.

### SEC-17: Privacy gaps (Medium → High before real users)
- `LoginHistory` stores IP and user agent indefinitely, with no retention policy.
- No data export, account deletion, consent capture, privacy policy or terms.
- The Settings UI shows forms for **bank account, payment cards, address, DOB and gender** with no backend (`pages/dashboard/components/*`). Wiring them naively would put PCI and sensitive PII in scope. Card data must **never** touch the platform; use the payment provider's hosted fields.
- The `Profile` schema contains DOB, gender and phone. Collect only what a feature needs.
- **Applicable regimes:** India **DPDP Act 2023** (INR pricing suggests an India-first market: notice, consent, purpose limitation, grievance officer, breach notification) and **GDPR** if you serve EU users. **DPDP children's provisions (verifiable parental consent for under-18s; no tracking or targeted advertising) apply**, because parents and schools are stated customer groups. **COPPA** applies too if you serve US children under 13. Corporate customers will add contractual requirements (DPAs, data residency, SSO, audit logs).

### SEC-18: Account lifecycle (Medium)
- No email verification (`isEmailVerified` unused), no password reset, no change-password, no MFA. Minimum password length is 6.
- **Fix.** Minimum length 10, check against breached passwords (k-anonymity HIBP API). Hashed single-use reset and verify tokens with expiry; the current schema stores them as plaintext unique columns (`User.token`, `resetPasswordToken`, `emailVerificationToken`), so hash them when implementing. Optional TOTP MFA for instructors and admins. Consider bcrypt cost 12, or argon2id.

### SEC-20: No tenant isolation model (High for B2B). **Status 2026-11-29: closed at the application layer on `feature/multi-tenancy`** (verified membership context, central scoping, 34 isolation tests). Postgres RLS as a second layer is the remaining follow-up.
- **Where.** BE `prisma/schema.prisma` has no organisation or tenant key. Controllers query globally.
- **Why it matters now.** CLAUDE.md commits the product to institutions, parents and corporate customers. The first org-scoped feature built on the current data-access pattern would rely on hand-written `where` clauses in each controller. One missed clause means cross-tenant exposure of student and minors' data (OWASP API1 BOLA at tenant level).
- **Fix.** Tenancy foundation (roadmap 2.8, RECOMMENDED_ARCHITECTURE.md §5a):
  - Membership-verified tenant context.
  - A tenant-scoped Prisma extension that refuses unscoped queries on tenant-owned models.
  - Postgres RLS as a second layer.
  - Cross-tenant tests in CI.

### SEC-14, SEC-15, SEC-19 (Low)
- SEC-14: add `allowedRoles` to `/teacher/*`. The API is already authoritative.
- SEC-15: add `.env` to FE `.gitignore`.
- SEC-19: enforce `JWT_SECRET.length ≥ 32` at boot. Pin the algorithm.

---

## 2. OWASP Top 10 (2021) mapping

| Category | Status | Findings |
|---|---|---|
| A01 Broken Access Control | 🔴 | SEC-02 (content exposure), SEC-04 (bans), SEC-05 (privileged fields). Ownership checks themselves are good ✅ |
| A02 Cryptographic Failures | 🟡 | bcrypt ✅. Plaintext token columns planned (SEC-18). HTTPS via Vercel ✅ |
| A03 Injection | 🔴 | SEC-01 XSS. SQL injection ✅ not found (Prisma only; one `$executeRawUnsafe` in **tests** with catalog-derived names) |
| A04 Insecure Design | 🟡 | Seed in prod (SEC-12), instructor self-service (SEC-05), toggle publish (BUG-13) |
| A05 Security Misconfiguration | 🟡 | No SPA headers (SEC-11). Helmet on API ✅. CORS allowlist ✅ |
| A06 Vulnerable Components | 🔴 | SEC-10 |
| A07 Identification & Auth Failures | 🔴 | SEC-03, SEC-07, SEC-08, SEC-18 |
| A08 Software & Data Integrity | 🟡 | No Dependabot, lockfiles ✅, `npm ci` ✅. Actions pinned to tags, not SHAs |
| A09 Logging & Monitoring Failures | 🔴 | SEC-13 |
| A10 SSRF | ✅ | The server never fetches user-supplied URLs today. Revisit when adding thumbnail import or webhooks |

## 3. OWASP API Security Top 10 (2023) mapping

| Category | Status | Notes |
|---|---|---|
| API1 BOLA | 🟢/🟡 | Ownership checks on all writes ✅ (tested). Progress endpoints scope by `req.user.id` ✅. Read model over-exposes (API3) |
| API2 Broken Authentication | 🔴 | SEC-03, SEC-04, SEC-06, SEC-07 |
| API3 BOPLA (object property level) | 🔴 | SEC-02 (`content` exposure); SEC-05 (`featured` writable) |
| API4 Unrestricted Resource Consumption | 🔴 | Unbounded `limit`, unbounded reviews, in-memory limiter (SEC-07/09) |
| API5 Broken Function Level AuthZ | 🟢 | `requireRole` on all instructor routes ✅; admin has no special functions yet |
| API6 Sensitive Business Flows | 🟡 | Instructor publishing; future enrollment and payment flows need idempotency |
| API7 SSRF | ✅ | N/A today |
| API8 Security Misconfiguration | 🟡 | 500s on bad input (SEC-09); generic error bodies ✅ (no stack traces) |
| API9 Improper Inventory | 🟡 | No versioning or OpenAPI; docs hand-written |
| API10 Unsafe Consumption of APIs | ✅ | None consumed |

## 4. ISO 27001:2022 / SOC 2 / privacy gap analysis

**None of these can be claimed today.** The table lists evidence that exists against evidence an auditor would expect.

| Control area | ISO 27001 Annex A | SOC 2 TSC | Evidence present | Gap |
|---|---|---|---|---|
| Access control & least privilege | A.5.15, A.5.18, A.8.2 | CC6.1–6.3 | Role enum, ownership checks, admin not self-assignable | No permission model, access reviews, admin MFA, or joiner/mover/leaver process; bans unenforced |
| Authentication | A.5.17, A.8.5 | CC6.1 | bcrypt hashing | No MFA, lockout, password policy, or session revocation |
| Secure development | A.8.25–8.29 | CC8.1 | CI runs tests and typecheck; commitlint; PR history | No SAST, dependency gate too lax, no threat model, no security review in PR template, no FE tests |
| Vulnerability management | A.8.8 | CC7.1 | — | Open highs and criticals; no SLA; no Dependabot |
| Logging & monitoring | A.8.15, A.8.16 | CC7.2–7.3 | — | No audit log, SIEM, alerting, or log retention |
| Change management | A.8.32 | CC8.1 | Git + CI | No environments (staging), approvals, or migration rollback plan; deploy mutates data |
| Backup & DR | A.8.13, A.5.30 | A1.2–A1.3 | Neon offers PITR (provider capability, **not evidenced** in config) | No documented RPO/RTO, restore test, or runbook |
| Incident management | A.5.24–5.28 | CC7.4–7.5 | — | No IR plan, on-call, or breach-notification procedure (DPDP: notify the Board and affected users) |
| Supplier management | A.5.19–5.22 | CC9.2 | Vercel, Neon (both SOC 2 vendors) | No vendor register or DPA tracking |
| Data protection & privacy | A.5.34 | P1–P8 | — | No notice, consent, DSAR, retention, or deletion; PII forms in UI |
| Asset & config management | A.5.9, A.8.9 | CC6.1 | `.env.example`, env checks at boot | No secret rotation process; FE `.env` not gitignored |

## 5. What is already good (keep it)
- No secrets in either repo's history (scanned; only placeholders).
- No raw SQL in application code. Prisma parameterises everything.
- Validation on every write body; generic 500 bodies without stack traces.
- Admin cannot be self-assigned (tested).
- Uniform 401 message for unknown email and bad password (tested).
- Draft courses invisible to non-owners (tested).
- Helmet, an explicit CORS allowlist, and `trust proxy` configured for Vercel.
