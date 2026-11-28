# Enterprise Readiness Scorecard

Audit date 2026-11-28 · backend `4e28df2` · frontend `032de1e`

**Scale:**
- **0**: absent
- **1**: ad hoc / demo-grade
- **2**: basic, with known gaps
- **3**: production-ready for an SMB SaaS
- **4**: enterprise-ready (audited controls, automation, evidence)
- **5**: best-in-class

Scores reflect **evidence in the repositories and the running build**, not intent. "Target (6 mo)" is what the roadmap should realistically reach.

| # | Dimension | Score | Evidence (✅ present / ❌ gap) | Target (6 mo) |
|---|---|---|---|---|
| 1 | **Scalability & high availability** | **2** | ✅ Stateless serverless API; pooled Neon connection; horizontal scale is automatic. ❌ In-memory rate limit; unbounded queries; missing FK indexes; no caching; single region; no read replicas (not needed yet). | 3 |
| 2 | **Security & data protection** | **1** | ✅ bcrypt, helmet, CORS allowlist, Zod on writes, ownership checks, no secrets in git. ❌ **Critical stored XSS** (verified); premium content exposed; bans unenforced; token in `localStorage`; 16 dependency advisories; no CSP on SPA; no MFA or reset. | 3 |
| 3 | **Multi-tenancy** | **0 (N/A?)** | ❌ No organisation or tenant concept. *Only relevant if selling to institutions*. Landing copy ("connect with your institution") and the parent-dashboard stub suggest it may be. **Product decision required.** | 0 or 2 |
| 4 | **RBAC / permissions** | **2** | ✅ Role enum; `requireRole`; per-resource ownership; admin not self-assignable (tested). ❌ No permission layer; 3 of 5 roles inert; no admin UI; FE routes unguarded; privileged fields writable by instructors. | 3 |
| 5 | **Database optimisation** | **2** | ✅ Unique constraints guard duplicates; migrations versioned; `directUrl` for migrations. ❌ Missing FK indexes; non-indexed ILIKE search; dual status fields; legacy progress tables; ~21 unused models; no `onDelete` policy. | 3 |
| 6 | **API architecture & versioning** | **2** | ✅ Consistent envelope; resource-oriented routes; field-level validation errors. ❌ No versioning; no OpenAPI; read DTOs absent (over-exposure); 500s on bad params; toggle endpoint; permissive token transport. | 3 |
| 7 | **Performance** | **2** | ✅ Vendor chunk splitting; TanStack Query caching. ❌ 430 KB main chunk, no lazy routes; no HTTP caching; unbounded includes; sequential non-transactional writes. | 3 |
| 8 | **Code quality & maintainability** | **3** | ✅ Strict TS on both sides; small, readable modules; consistent conventions; commitlint; recent commits are well-scoped. ❌ No service layer; ~35% of non-primitive FE code unreachable; duplicated clients and types; docs drift. | 3–4 |
| 9 | **Automated testing** | **2** | ✅ 22 real-DB integration tests on CI (auth, access control, visibility, enrollment, progress). ❌ **Zero FE tests**; no e2e; no coverage; several BE endpoints untested (update/delete, query validation, ban). | 3 |
| 10 | **CI/CD & deployment automation** | **2** | ✅ CI on push/PR for both repos; auto-deploy via Vercel; migrations applied automatically. ❌ Demo seed in production build; no staging environment; no migration safety checks; audit gate only on *critical*; actions not SHA-pinned; no Dependabot. | 3 |
| 11 | **Backup & disaster recovery** | **1** | ✅ Managed Postgres (Neon offers PITR; **retention and tier not evidenced**). ❌ No documented RPO/RTO, restore test, runbook, or export of critical data; the deploy pipeline itself destroys data (seed). | 3 |
| 12 | **Monitoring & observability** | **0–1** | ✅ `/api/health` liveness. ❌ No structured logs, request IDs, metrics, tracing, error tracking, uptime alerting, or DB-aware readiness. | 3 |
| 13 | **Error handling & audit trails** | **1** | ✅ Central error handler; no stack traces leaked; Zod → 400. ❌ Prisma/known errors → 500; failed logins not logged; no audit log of admin/instructor actions; login history retained indefinitely. | 3 |
| 14 | **Accessibility & responsive design** | **2** | ✅ Radix primitives (keyboard and ARIA baked in); Tailwind responsive grids on catalog/detail; `use-mobile` sidebar. ❌ 0 `aria-label`s in page code; icon-only buttons unlabeled (player sidebar toggle, header bell partly); custom dropdowns in settings; player sidebar fixed at 288px with an absolutely positioned toggle (poor on phones); no automated a11y checks (axe). WCAG 2.1 AA **not** evidenced. | 3 |
| 15 | **Documentation** | **3** | ✅ READMEs, API reference, architecture, PRD, flows, setup guide, live demo links. ❌ Docs overstate security; no runbooks, ADRs, OpenAPI, or security/incident docs. | 4 |
| — | **Compliance (ISO 27001 / SOC 2 / GDPR / DPDP)** | **0–1** | See SECURITY_AUDIT §4. **No certification or attestation can be claimed.** Vendors (Vercel, Neon) hold their own SOC 2 reports, which helps a future audit but doesn't transfer. | Readiness for a SOC 2 Type I in ~9–12 mo, if required |

### Overall

| Weighted view | Score |
|---|---|
| Unweighted mean of dimensions 1–15 (multi-tenancy excluded) | **1.8 / 5** |
| Security-weighted (security, RBAC, observability, DR ×2) | **1.7 / 5** |

**Interpretation:** this is a well-built **demo/MVP**. It is safe to keep running as a public demo with only free, public YouTube content, but **only after SEC-01 is fixed**. It is **not ready** for paying customers, real learner PII, or institutional buyers. Phase 0 plus Phase 1 of the roadmap (about 4 weeks for one engineer) moves Security to 3 and brings the overall score to roughly 2.6.

### Radar (text)

```
Code quality     ███░░  3
Documentation    ███░░  3
Scalability      ██░░░  2
RBAC             ██░░░  2
Database         ██░░░  2
API design       ██░░░  2
Performance      ██░░░  2
Testing          ██░░░  2
CI/CD            ██░░░  2
Accessibility    ██░░░  2
Security         █░░░░  1
Backup/DR        █░░░░  1
Errors/Audit     █░░░░  1
Observability    ▌░░░░  0.5
Multi-tenancy    ░░░░░  0 (decision)
```
