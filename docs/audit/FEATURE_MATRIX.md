# Feature Matrix

Audit date 2026-11-28 · backend `4e28df2` · frontend `032de1e` · read-only assessment

## 1. Classification scheme

| Class | Meaning (applied strictly) |
|---|---|
| **VERIFIED** | Implemented and verified. DB, API and UI are wired end to end, and the behaviour was confirmed by an automated test or an executed probe. |
| **IMPROVE** | Implemented but needs improvement. Works end to end, with confirmed defects or hardening gaps. |
| **PARTIAL** | Partially implemented. Some of the expected behaviour exists, and key parts are missing. |
| **UI-ONLY** | UI only. Screens exist with no API calls or persistence. |
| **BE-ONLY** | Backend only. API (or schema plus API) exists with no UI. |
| **BROKEN** | Broken or disconnected. Code exists but fails, is unreachable, or contradicts its purpose. |
| **NONE** | Not implemented. At most an unused schema model (noted as "schema only"). |

Columns: **DB / API / UI / Test** use ✅ present · 🟡 partial · ❌ absent · 📐 schema only.

## 2. Inventory

### Identity & access
| Feature | DB | API | UI | Test | Class | Evidence |
|---|---|---|---|---|---|---|
| Sign up (student/instructor) | ✅ | ✅ | ✅ | ✅ | **IMPROVE** | BE `auth.controller.ts:17`; FE `pages/auth/Signup.tsx`. Instructor role self-assignable (SEC-05); enumeration (SEC-08). |
| Log in | ✅ | ✅ | ✅ | ✅ | **IMPROVE** | BE `auth.controller.ts:69`; FE `pages/auth/Login.tsx`. Bans not enforced (SEC-04, probe). |
| Demo one-click login | ✅ | ✅ | ✅ | — | **VERIFIED** (demo-only) | FE `Login.tsx:6` |
| Logout | — | ❌ | 🟡 | — | **BROKEN** | Only reachable on `/unauthorized` (FE `Unauthorized.tsx:21`); no server logout (probe 404) |
| Session expiry handling | — | ✅ (401) | ❌ | — | **BROKEN** | FE keeps `isAuthenticated` after expiry; no 401 handling (`lib/api.ts:24`) |
| Refresh / revocation | ❌ | ❌ | ❌ | — | **NONE** | — |
| Password reset / email verify | 📐 | ❌ | ❌ | — | **NONE** (schema only) | `schema.prisma:74,82-85` |
| Change password | — | ❌ | 🟡 | — | **UI-ONLY** | FE `PasswordUpdate.tsx` (no handler) |
| MFA | 📐 (`OTPType`) | ❌ | ❌ | — | **NONE** | — |
| Ban / deactivate | 📐 | ❌ | ❌ | — | **BROKEN** | Fields exist, never enforced (probe: 200/200) |
| Login history | ✅ | 🟡 | ❌ | — | **BE-ONLY** | Success-only writes (`auth.controller.ts:103`) |
| API role guards + ownership | ✅ | ✅ | — | ✅ | **VERIFIED** | `middlewares/auth.ts:83`; tests `courses.test.ts` |
| FE role-based navigation | — | — | 🟡 | — | **PARTIAL** | Menus by role; routes unguarded (`routes/index.tsx`) |
| MODERATOR / SUPPORT roles | 📐 | ❌ | ❌ | — | **NONE** | Enum only |

### Catalog & discovery
| Feature | DB | API | UI | Test | Class | Evidence |
|---|---|---|---|---|---|---|
| Published catalog + pagination | ✅ | ✅ | ✅ | ✅ | **IMPROVE** | `course.controller.ts:106`; bad params → 500, unbounded `limit` (probe) |
| Search + level filter | ✅ | ✅ | ✅ | — | **IMPROVE** | Non-indexed ILIKE; `level=FOO` → 500 |
| Tag / subject filter | ✅ | ✅ | ❌ | — | **BE-ONLY** | `course.controller.ts:132-145` |
| Tag / subject management | ✅ | ❌ | ❌ | — | **NONE** (schema only) | — |
| Course detail + curriculum | ✅ | ✅ | ✅ | ✅ | **IMPROVE** | Content leak (SEC-02), undefined order (BUG-01) |
| Featured courses | ✅ | ✅ | 🟡 | — | **IMPROVE** | Instructor-writable flag (SEC-05) |
| Private courses (`isPrivate`) | 📐 | ❌ (ignored) | ❌ | — | **BROKEN** | Accepted on write, never honoured on read |
| Reviews & ratings | ✅ | 🟡 (read) | ❌ | — | **BE-ONLY** | Included in detail; no create; FE `CompletedTab.tsx:71` TODO in dead code |

### Authoring (teacher / instructor)
| Feature | DB | API | UI | Test | Class | Evidence |
|---|---|---|---|---|---|---|
| Create course | ✅ | ✅ | ✅ | ✅ | **VERIFIED** | FE `CreateCourse.tsx`; test `courses.test.ts` |
| Edit course details | ✅ | ✅ | ❌ | — | **BE-ONLY** | `useUpdateCourse` defined, never used |
| Add section | ✅ | ✅ | ✅ | ✅ | **IMPROVE** | Always `order: 0` (FE `CourseEditor.tsx:40`) |
| Add lesson | ✅ | ✅ | ✅ | ✅ | **IMPROVE** | Unvalidated URL → stored XSS (SEC-01, verified) |
| Edit section / lesson | ✅ | ✅ | ❌ | — | **BE-ONLY** | `PUT /sections/:id`, `/subsections/:id` |
| Delete section / lesson | ✅ | ✅ | ✅ | — | **IMPROVE** | Works; cascades learner progress; untested |
| Reorder curriculum | ✅ | ❌ | ❌ | — | **NONE** | — |
| Publish / unpublish | ✅ | ✅ | ✅ | ✅ | **IMPROVE** | Toggle semantics; unpublish locks out learners (BUG-06) |
| Review/approval workflow | 📐 | ❌ | ❌ | — | **NONE** (schema only) | `CourseStatus.REVIEW` unused |
| Media upload | ❌ | ❌ | ❌ | — | **NONE** | — |
| Course archive / delete | 📐 | ❌ | ❌ | — | **NONE** | — |
| Announcements, resources | 📐 | ❌ | ❌ | — | **NONE** (schema only) | — |
| Instructor "Students" page | — | ❌ | placeholder | — | **NONE** | `routes/index.tsx:65` "coming soon" |

### Learning (student)
| Feature | DB | API | UI | Test | Class | Evidence |
|---|---|---|---|---|---|---|
| Free enrollment | ✅ | ✅ | ✅ | ✅ | **IMPROVE** | Race → 500 (probe) |
| Paid enrollment | 🟡 | ❌ (402) | 🟡 | ✅ (402) | **NONE** | `enrollment.controller.ts:23` |
| My enrollments | ✅ | ✅ | ✅ | ✅ | **VERIFIED** | FE `dashboard/components/Courses.tsx:12` |
| Video player | ✅ | ✅ | ✅ | — | **IMPROVE** | XSS sink (`CoursePlayer.tsx:23-50`) |
| Document / audio lessons | ✅ | ✅ | ❌ | — | **BROKEN** | Rendered as `<video>` (`CoursePlayer.tsx:252`) |
| Mark complete + progress % | ✅ | ✅ | ✅ | ✅ | **IMPROVE** | Stale % after curriculum change (probe) |
| Course completion | 📐 | ❌ | ❌ | — | **NONE** | `completedAt` never set (probe) |
| Resume, time spent, notes, bookmarks | 📐 | ❌ | ❌ | — | **NONE** (schema only) | — |
| Student dashboard overview | ✅ | ✅ | ✅ | — | **VERIFIED** (by probe of underlying APIs) | FE `Overview.tsx:55` |
| Assignments / grades / schedule / calendar / messages / resources pages | — | ❌ | placeholder | — | **NONE** | `routes/index.tsx:48-53` "coming soon" |
| "My Course" tabs, assignments table, deadlines, progress cards | — | ❌ | 🟡 | — | **BROKEN** (unreachable mock code) | FE `MyCourse.tsx`, `HomeTab.tsx`, `InProgressTab.tsx`, `CompletedTab.tsx`, `UpcomingTab.tsx`, `Assignments.tsx` etc.; not routed |

### Assessment & credentials
| Feature | DB | API | UI | Test | Class |
|---|---|---|---|---|---|
| Quizzes / questions / attempts | 📐 | ❌ | ❌ | — | **NONE** (schema only) |
| Assignments / submissions / grading | 📐 | ❌ | unrouted mock | — | **NONE** (schema only) |
| Certificates | 📐 | ❌ | unrouted mock | — | **NONE** (schema only) |
| Achievements | 📐 | ❌ | ❌ | — | **NONE** (schema only) |

### Commerce
| Feature | DB | API | UI | Test | Class | Evidence |
|---|---|---|---|---|---|---|
| Checkout / payments / refunds / invoices | ❌ | ❌ | ❌ | — | **NONE** | — |
| Saved payment methods | ❌ | ❌ | 🟡 | — | **UI-ONLY** | FE `PaymentMethod.tsx` |
| Instructor payout bank details | ❌ | ❌ | 🟡 | — | **UI-ONLY** | FE `BankInformation.tsx` |

### Profile, settings, communication
| Feature | DB | API | UI | Test | Class | Evidence |
|---|---|---|---|---|---|---|
| Profile, address | 📐 | ❌ | 🟡 | — | **UI-ONLY** | FE `Profile.tsx`, `Address.tsx` |
| Notification preferences | ❌ | ❌ | 🟡 | — | **UI-ONLY** | FE `Notification.tsx` |
| Header search / bell / avatar | — | ❌ | 🟡 | — | **UI-ONLY** | FE `components/ui/header.tsx` |
| Email (transactional) | ❌ | ❌ | ❌ | — | **NONE** | — |
| In-app / push notifications | 📐 | ❌ | ❌ | — | **NONE** (schema only) | — |
| Discussions, support tickets | 📐 | ❌ | ❌ | — | **NONE** (schema only) | — |

### Organisations, parents, administration, analytics
| Feature | DB | API | UI | Test | Class | Evidence |
|---|---|---|---|---|---|---|
| Organisations / memberships / tenancy | ❌ | ❌ | ❌ | — | **NONE** | No tenant column anywhere |
| Cohorts / classes / seat licences | ❌ | ❌ | ❌ | — | **NONE** | — |
| Parent dashboard / guardian links | ❌ | ❌ | stub | — | **BROKEN** (stub, unrouted) | FE `pages/dashboard/parent/parent.dashboard.tsx` |
| Admin console | — | 🟡 (ownership bypass) | ❌ | — | **NONE** | Login sends admins to `/student` (`Login.tsx:31`) |
| Audit log | ❌ | ❌ | ❌ | — | **NONE** | — |
| Course / platform analytics | 📐 | ❌ | ❌ | — | **NONE** (schema only) | — |
| Health check | — | ✅ | — | — | **IMPROVE** | Doesn't check the DB |

### Totals

| Class | Count | Share |
|---|---|---|
| VERIFIED | 5 | 8% |
| IMPROVE | 14 | 21% |
| PARTIAL | 1 | 2% |
| UI-ONLY | 6 | 9% |
| BE-ONLY | 5 | 8% |
| BROKEN | 7 | 11% |
| NONE | 28 | 42% |
| **Total features assessed** | **66** | |

Only **29%** of assessed features work end to end (VERIFIED + IMPROVE). Every one of them is in the B2C core loop.

## 3. End-to-end workflow traces

### W1: Student discovers, enrolls and learns (core loop): **works, with defects**
```
FE CourseListing ──GET /api/courses?search&level&page──▶ BE getCourses ──▶ Course(published=true)  ✅
FE CourseDetail ──GET /api/courses/:id (optionalAuth)──▶ getCourseById ──▶ Course+Section+SubSection(+content!)  ⚠ SEC-02, BUG-01
FE CourseDetail ──GET /api/courses/:id/enrollment──▶ checkEnrollment ──▶ Enrollment  ✅
FE "Enroll for Free" ──POST /api/courses/:id/enroll──▶ enrollInCourse ──▶ $tx[Enrollment, CourseProgress]  ✅ (race → 500)
FE CoursePlayer ──GET course + enrollment + /api/progress/:id──▶ ✅ ; renders content in <iframe>/<video>  ❌ SEC-01, BUG-02
FE "Mark complete" ──POST /api/progress/:cid/subsections/:sid──▶ markSubSectionComplete ──▶ upsert SubSectionProgress, recompute %  ✅ (stale %, BUG-05)
FE Dashboard ──GET /api/enrollments/me──▶ getMyEnrollments ──▶ Enrollment + CourseProgress.progress  ✅
```

### W2: Instructor authors and publishes: **works, but can't edit**
```
FE CreateCourse (zod) ──POST /api/courses──▶ createCourse (role check, zod) ──▶ Course(+tags/subjects/... nested)  ✅
FE CourseEditor ──POST /api/courses/:id/sections {order:0}──▶ createSection (owner check)  ⚠ BUG-01
FE CourseEditor ──POST /api/sections/:id/subsections──▶ createSubSection (owner check; content unvalidated)  ❌ SEC-01
FE CourseEditor ──DELETE /api/sections/:id | /api/subsections/:id──▶ $tx cleanup + delete (cascades progress)  ✅
FE "Publish" ──PUT /api/courses/:id/publish──▶ toggle published  ✅ (toggle, BUG-13)
(edit course/section/lesson) ── PUT endpoints exist ── no FE caller  ❌ disconnected
```

### W3: Account lifecycle: **disconnected**
```
Login ✅ → token in localStorage → 24h → expires → FE still "logged in" → every query fails  ❌ BUG-04
Logout: no control in app shell  ❌ BUG-03 ; no server endpoint  ❌
Forgot password / verify email / change password  ❌ (UI form for change password does nothing)
Admin bans user → user keeps logging in  ❌ SEC-04
```

### W4: Settings & profile: **UI only**
```
FE Settings (6 tabs) ── no API calls ── nothing persisted  ❌
```

### W5: Paid course: **blocked by design, content leaks**
```
FE shows "Payment coming soon" ✅ ; BE returns 402 ✅ ; BE returns premium lesson URLs to anyone  ❌ SEC-02
```

## 4. Product completeness by persona

Completeness is the share of **must-have capabilities for that persona** that are VERIFIED or IMPROVE. The capability lists are the minimum a buyer in that segment would expect from an EdTech SaaS.

| Persona | Must-have capabilities (✅ = VERIFIED/IMPROVE, 🟡 = partial/UI-only/BE-only, ❌ = none/broken) | Completeness |
|---|---|---|
| **Students (B2C learners)** | ✅ sign up/login · ✅ browse/search · ✅ free enroll · ✅ watch video · ✅ track progress · ✅ my courses · ❌ pay · ❌ logout/session · ❌ password reset · ❌ quizzes · ❌ certificates · ❌ notifications · 🟡 profile/settings · ❌ non-video lessons · ❌ reviews | **~40%** |
| **Teachers / instructors** | ✅ create course · ✅ add sections/lessons · ✅ publish · ✅ list courses + counts · ❌ edit/reorder content · ❌ upload media · ❌ see their students · ❌ assessments & grading · ❌ analytics · ❌ announcements/Q&A · ❌ payouts | **~35%** |
| **Parents / guardians** | ❌ guardian account · ❌ link to child with consent · ❌ view child progress · ❌ notifications · ❌ privacy controls for minors (stub page only, unrouted) | **0%** |
| **Institutions (schools, universities)** | ❌ organisation/tenant · ❌ member and role management · ❌ classes/cohorts · ❌ private org catalog · ❌ bulk enrollment · ❌ grading/reports · ❌ SSO/rostering · ❌ data isolation guarantees | **0%** |
| **Corporate training clients** | ❌ organisation/tenant · ❌ seat licences · ❌ assigned learning paths with due dates · ❌ compliance completion reports · ❌ SSO/SCIM · ❌ invoicing · ❌ audit logs · ❌ data residency/DPA | **0%** |
| **Platform administrators** | 🟡 ADMIN bypasses ownership via API · ❌ admin UI · ❌ user search/ban/role change · ❌ course moderation/feature · ❌ instructor approval · ❌ audit log · ❌ platform metrics · ❌ support tooling | **~5%** |

**Reading:** the platform is a B2C learning-loop MVP. Four of the six target personas have essentially no product today. All the B2B personas depend on the tenancy foundation (`docs/ENTERPRISE_ROADMAP.md` item 2.8).
