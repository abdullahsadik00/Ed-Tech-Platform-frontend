# Enterprise Readiness

Audit date 2026-11-28 · backend `4e28df2` · frontend `032de1e` · read-only assessment
Detailed evidence: `docs/audit/` (TECH_STACK, FEATURE_MATRIX, ARCHITECTURE_AUDIT, SECURITY_AUDIT, TECHNICAL_DEBT).

## 1. Scoring methodology

**Scale (0–5), anchored to observable evidence:**

| Score | Meaning |
|---|---|
| 0 | Absent |
| 1 | Ad hoc or demo-grade. Critical gaps, or a verified exploitable defect. |
| 2 | Basic. Works for the happy path, with known material gaps. |
| 3 | Production-ready for an SMB SaaS. Gaps are minor and tracked. |
| 4 | Enterprise-ready. Controls are automated, evidenced and repeatable (an auditor could test them). |
| 5 | Best in class. Continuously measured and improved. |

**Rules applied:**
1. **Evidence only.** A score is earned only by code, config or executed behaviour in the repositories. Folders, UI, schema models or docs alone earn nothing.
2. **Verified defects cap scores.** A verified Critical issue caps that dimension at 1. A verified High issue caps it at 2.
3. **Half points** are used when a dimension is clearly between anchors.
4. **Settings outside the repos** (Vercel, Neon, GitHub) are not visible, so I treat them as unknown and give them no credit. This only lowers scores where those settings would matter (DevOps, backups).
5. **Confidence** shows how the evidence was gathered:
   - **High:** behaviour executed (tests, probe, browser) or code read in full.
   - **Medium:** code read, but runtime or external configuration not observed.
   - **Low:** largely inferred.

## 2. Scores

| Dimension | Score | Confidence | Evidence for | Evidence against (caps applied) |
|---|---|---|---|---|
| **Architecture** | **2.0** | High | Clear two-tier monolith; consistent layering; thin FE data layer with TanStack Query; serverless-aware bootstrap | No service or domain layer (ARC-01); raw models as API output (ARC-02); scattered authZ (ARC-03); **no tenancy model** despite B2B scope (SEC-20, TD-23); deploy mutates data (ARC-05) |
| **Security** | **1.0** | High | bcrypt; helmet; CORS allowlist; Zod on writes; ownership checks (tested); no secrets in git history | **Verified Critical stored XSS → token theft (SEC-01)** caps at 1. Also premium content exposed (SEC-02), bans ignored (SEC-04), 16 dependency advisories (SEC-10), JS-readable tokens without revocation (SEC-03). |
| **Backend** | **2.5** | High | Strict TS; Zod body validation; uniform envelope; central error handler; transactions on enroll/delete; 22 passing integration tests | Unvalidated params → 500s (probe); unbounded `limit`; Prisma errors → 500; non-transactional progress writes; no logging, versioning or OpenAPI. Verified High findings cap at 2.5 (exceeds 2 only because the core is genuinely solid). |
| **Frontend** | **2.0** | High | Strict TS; builds clean; 0 lint errors; consistent shadcn/Tailwind design system; loading skeletons and toasts on core pages | XSS sink in player (SEC-01); no logout or 401 handling (BUG-03/04); document lessons broken (BUG-02); Settings is UI-only; ~2.3k lines unreachable; no route splitting (430 KB main chunk); no tests |
| **Database** | **2.0** | High | Normalised core; unique constraints prevent duplicate enrollment/progress (tested); versioned migrations; pooled + direct URLs | Missing FK indexes; dual lifecycle fields; legacy progress tables; ~21 speculative models; no `onDelete` policy; no tenant key; order not unique per parent; no search index |
| **UX** | **2.0** | Medium | Coherent visual language; responsive catalog and detail grids; skeleton loading states; clear enrollment CTA states | Shuffled curriculum (BUG-01); stuck sessions (BUG-04); no logout; mock screens that look functional (Settings, header search and bell); "coming soon" for 9 menu items; player sidebar not mobile-friendly; 0 `aria-label`s in page code. *No usability test or device screenshots; judged from code.* |
| **Testing** | **2.0** | High | BE integration suite on a real Postgres in CI covering auth, access control, visibility, enrollment and progress (22/22 executed) | **No FE tests at all**; no e2e; no coverage measurement; untested BE paths (update/delete, params, bans); no migration or rollback tests; no tenant-isolation tests |
| **DevOps** | **1.5** | Medium | CI on every push/PR for both repos; automatic deploys; migrations automated; lockfiles + `npm ci` | Demo seed runs in the production build (SEC-12); no staging; audit gate only on *critical* (none on BE); no observability, alerting or DR runbook; actions not SHA-pinned; no Dependabot. *Vercel/Neon/GitHub settings not visible.* |
| **Scalability** | **2.0** | Medium | Stateless serverless API scales horizontally; Neon pooler; client caching | In-memory rate limit per instance; unbounded queries; sequential-scan search; no HTTP caching; no queue for async work. *No load test performed.* |
| **Product completeness** | **1.0** | High | B2C core loop works end to end (browse → enroll → learn → progress; author → publish) | 29% of 66 assessed features work end to end. Students ~40%, teachers ~35%, platform admins ~5%, **parents, institutions and corporate clients 0%** (FEATURE_MATRIX §4). No payments, assessments, certificates, notifications or tenancy. |

### Overall

| View | Score |
|---|---|
| Unweighted mean of the 10 dimensions | **1.8 / 5** |
| Risk-weighted (Security, Architecture and Product completeness ×2) | **1.7 / 5** |
| Overall confidence | **High** for code-level findings. **Medium** for operations, UX and scale (no visibility of hosting settings, no load or usability tests). |

## 3. Supplementary operational dimensions

These feed into the scores above. They're listed separately because enterprise buyers and auditors ask about them directly.

| Dimension | Score | Confidence | Notes |
|---|---|---|---|
| Multi-tenancy & data isolation | 0 | High | Not started (ARCHITECTURE_AUDIT §5). Required by CLAUDE.md. |
| RBAC / permissions | 2 | High | Roles + ownership work. No permission layer; platform and org roles not separated. |
| API design & versioning | 2 | High | Consistent envelope; no versioning or OpenAPI; DTOs missing |
| Observability | 0.5 | High | Health endpoint only |
| Error handling & audit trail | 1 | High | Central handler; no audit log; failed logins unrecorded |
| Backup & disaster recovery | 1 | Low | Provider PITR likely, but not evidenced; no runbook or restore test |
| Accessibility | 2 | Medium | Radix primitives; no labels on icon buttons; no axe checks; WCAG AA not evidenced |
| Documentation | 3 | High | Good READMEs, API reference, PRD and flows; some overstate controls; no runbooks or ADRs |
| Compliance (ISO 27001 / SOC 2 / DPDP / GDPR / COPPA) | 0–1 | High | **No claim possible** (SECURITY_AUDIT §4). Minors' data in scope. |

## 4. What it would take to reach 3 ("production-ready") across the board

| Dimension | From → To | Key roadmap items (`docs/ENTERPRISE_ROADMAP.md`) |
|---|---|---|
| Security | 1 → 3 | 1.1–1.4, 1.8, 3.1–3.8 |
| Architecture | 2 → 3 | 2.8 tenancy foundation, 2.1–2.5 |
| Backend | 2.5 → 3 | 1.5, 4.1–4.8, 3.6 |
| Frontend | 2 → 3 | 1.1, 1.7, 1.9, 5.1–5.6 |
| Database | 2 → 3 | 6.1–6.6, 2.8 |
| UX | 2 → 3 | 1.6, 1.7, 5.1, 5.2, 5.7, 5.8 |
| Testing | 2 → 3 | 9.1–9.8 |
| DevOps | 1.5 → 3 | 1.8, 8.1–8.6 |
| Scalability | 2 → 3 | 7.1–7.6 |
| Product completeness | 1 → 3 | 10.1–10.12 (needs all of the above first) |

**Realistic timeline:** with 1–2 engineers, Security, Backend, Frontend, UX and DevOps can reach 3 in about 8–10 weeks (Phases 0–2). Product completeness at 3 for all six personas is a 2–3 quarter effort that depends on tenancy, payments and assessments.

**Do not claim enterprise readiness** until at least:
- tenant isolation is tested in CI,
- an audit log exists,
- backups have been restore-tested, and
- no High security findings remain open.

## 5. Re-assessment after Phase 0 (2026-11-28, branch not yet merged)

The same method and caps as §1 apply. Only dimensions with new evidence changed.

| Dimension | Before | After | Evidence | Remaining cap |
|---|---|---|---|---|
| Security | 1.0 | **2.0** | SEC-01 fixed and the exploit re-tested in a browser (not executed). SEC-02, SEC-04 and SEC-12 fixed. 0 BE / 2 moderate FE advisories. 20 BE security tests (16 fail on old code). | Open Highs (SEC-03/05/07/20) cap at 2 |
| Frontend | 2.0 | **2.5** | Type-aware safe player; logout; expired/rejected session handling; enroll-flow fix; 45 unit tests | Mock settings UI, no route splitting, no CSP |
| Testing | 2.0 | **2.5** | BE 22 → 64 integration tests; FE 0 → 45 unit tests in CI; 15/15 browser e2e run (not yet committed) | No committed e2e, no coverage gate, no tenant tests |
| DevOps | 1.5 | **2.0** | Seed no longer destructive by default; `high` audit gates in both CIs; FE tests in CI | No staging, observability or DR runbook |
| **Overall (10 dims)** | **1.8** | **2.1** | | |

**Confidence: High** for code and test evidence. These scores apply in production only once the branch is merged and deployed.

## 6. Re-assessment after Phase 1 (2026-11-28, branch not yet merged)

| Dimension | After P0 | After P1 | Evidence | Remaining cap / gap |
|---|---|---|---|---|
| Architecture | 2.0 | **2.5** | Services introduced (session, account, password, instructor applications); config module; replaceable mailer; same-origin API | No tenancy; most course logic still in controllers; no versioning |
| Security | 2.0 | **2.0 (capped)** | All audit Highs closed except SEC-20. Cookie sessions with rotation and replay detection, CSRF check, shared-store throttling, account recovery, instructor approval, CSP. 0 advisories. | **SEC-20 (High) caps at 2**; evidence otherwise ≈ 3 |
| Backend | 2.5 | **3.0** | 125 integration tests; transactional multi-step writes in new code; consistent 4xx semantics | No structured logging or audit log; no OpenAPI |
| Frontend | 2.5 | **2.5** | Cookie client with silent refresh; recovery, apply and admin pages; role guards; 47 unit tests | 5 of 6 Settings tabs still UI-only; 506 KB main chunk |
| UX | 2.0 | **2.5** | Logout, recovery, verification banner, role-correct landing, toasts off the menu | No course editing; many "coming soon" items |
| Product completeness | 1.0 | **1.5** | Admin persona ~5% → ~20%; students ~40% → ~50% | B2B personas 0% |
| Testing, DevOps, Database, Scalability | 2.5 / 2.0 / 2.0 / 2.0 | unchanged | New tables indexed; shared limiter; CI gates unchanged | No committed e2e, staging, observability or tenant tests |
| **Overall (10 dims)** | **2.1** | **2.3** | | |

**Confidence: High** for code and tests; **Medium** for production behaviour behind the Vercel rewrite (client IP hop count, cookie behaviour on the real domains). Verify after deploy (rollout checklist, step 6).

## 7. Re-assessment after Phase 2, step 1: tenancy foundation (2026-11-29, branch not yet merged)

| Dimension | After P1 | Now | Evidence | Remaining gap |
|---|---|---|---|---|
| Architecture | 2.5 | **3.0** | Tenant context middleware plus a central scoping service used by every course-data path; org service; platform vs org roles separated | RLS layer; remaining controllers not yet in services; no versioning |
| Security | 2.0 (capped) | **2.5** | SEC-20 closed at the application layer: verified membership, 401/404 parity, no implicit admin access, body tenant ignored, 34 isolation tests, mutation-checked | Privacy baseline (SEC-17, High before real users), audit log (SEC-13), RLS second layer |
| Database | 2.0 | **2.5** | Tenant keys with `RESTRICT`, composite indexes, membership uniqueness | Legacy columns and dual status fields (TD-02/04) |
| Product completeness | 1.5 | **2.0** | Institutions and companies: private org catalog, members and roles, org-scoped authoring and enrollment | Invitations, cohorts, seats, reports, SSO, guardians |
| Backend, Frontend, UX, Testing, DevOps, Scalability | 3.0 / 2.5 / 2.5 / 2.5 / 2.0 / 2.0 | unchanged | BE 160 tests, FE 55, tenancy e2e 14/14 | Committed e2e suite, observability, staging |
| **Overall (10 dims)** | **2.3** | **2.5** | | |

Multi-tenancy (supplementary dimension): **0 → 2.5**.

Persona coverage:
- Institutions: ~0% → ~15%
- Corporate clients: ~0% → ~10%
- Parents: still 0%; needs guardian links

**Confidence: High** for application-layer isolation (tests plus mutation check). Production cookie and proxy behaviour still needs the post-deploy checks in the rollout checklist.

## 8. Re-assessment after Phase 2, step 2 (2026-11-29, branch not yet merged)

| Dimension | Step 1 | Now | Evidence | Remaining gap |
|---|---|---|---|---|
| Security | 2.5 | **3.0** | Two independent isolation layers (mutation-checked); append-only audit log of privileged actions; invitations bound to email; no open High findings in the audit register | Privacy baseline (SEC-17) before real users; MFA for admins (3.9) |
| DevOps | 2.0 | **2.5** | Structured JSON logs with request ids and redaction; DB-aware `/api/ready` for monitors | Sentry/alerting (needs a DSN), staging environment, DR runbook |
| Other dimensions | | unchanged | BE 200 tests, FE 55, e2e (invite 15/15, tenancy 14/14, Phase 1 18/18) | Committed e2e suite, observability backend, service layer for the remaining modules |
| **Overall (10 dims)** | **2.5** | **2.6** | | |

The landing page on `feature/landing-page` (stacked on this branch) is assessed separately in its PR. It also fixes an app-wide rendering bug (theme colours not mapped: invisible primary buttons and menu backgrounds), which raises UX once merged.
