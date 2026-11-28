# Feature Completion Matrix

Audit date 2026-11-28 · backend `4e28df2` · frontend `032de1e`

**Legend:** ✅ complete & verified · 🟡 partial · 🎨 UI mock only (no data, no API) · 📐 schema only · ❌ absent · 🧪 covered by automated tests
**Completion %** is a judgement of how much of the *expected production behaviour* exists across DB, API, UI and tests. Folders, components or models that exist do not count unless code paths actually use them.

## 1. Summary by domain

| Domain | Completion | Notes |
|---|---|---|
| Identity & access | **40%** | Signup/login work. No reset, verification, logout, session revocation, ban enforcement or MFA |
| Course catalog & discovery | **70%** | Works. Lacks param validation, taxonomy management and ordering |
| Course authoring | **50%** | Create/add/delete/publish. No edit, reorder, media upload or review workflow |
| Learning experience | **55%** | Video player and progress work. Document lessons broken; no resume, notes or completion state |
| Enrollment & commerce | **15%** | Free enrollment only. Payments absent |
| Assessments | **0%** (📐) | Quiz/Assignment models only |
| Certificates | **0%** (📐) | |
| Communication | **0%** (📐) | Notifications, discussions, announcements, email |
| User profile & settings | **5%** (🎨) | Six static forms |
| Administration | **5%** | ADMIN can bypass ownership checks via API; no UI |
| Analytics & reporting | **5%** | Enrollment count only |
| Platform / ops | **30%** | CI + BE tests; no observability, DR, staging or FE tests |

## 2. Detailed matrix

| Feature | DB | API | UI | Tests | Status | Paths | Priority to finish |
|---|---|---|---|---|---|---|---|
| **Identity** |||||||
| Sign up (student / instructor) | ✅ | ✅ | ✅ | 🧪 | ✅ | BE `auth.controller.ts:17`; FE `pages/auth/Signup.tsx` | — |
| Log in | ✅ | ✅ | ✅ | 🧪 | ✅ | BE `auth.controller.ts:69`; FE `pages/auth/Login.tsx` | — |
| One-click demo login | ✅ | ✅ | ✅ | — | ✅ (demo only) | FE `Login.tsx:6` | Remove in prod |
| Logout | — | ❌ | 🟡 (only on `/unauthorized`) | — | 🟡 | FE `pages/Unauthorized.tsx:21` | High |
| Session refresh / revocation | ❌ | ❌ | ❌ | — | ❌ | — | High |
| Password reset | 📐 | ❌ | ❌ | — | ❌ | BE `schema.prisma:83-84` | High |
| Email verification | 📐 | ❌ | ❌ | — | ❌ | BE `schema.prisma:74,85` | High |
| Change password | — | ❌ | 🎨 | — | 🎨 | FE `PasswordUpdate.tsx` | High |
| MFA | 📐 (`OTPType` enum, unused) | ❌ | ❌ | — | ❌ | — | Medium (admins) |
| Ban / deactivate | 📐 | ❌ (not enforced) | ❌ | — | ❌ | BE `middlewares/auth.ts:42` | High |
| Login history | ✅ (success only) | 🟡 | ❌ | — | 🟡 | BE `auth.controller.ts:103` | Medium |
| **Authorization** |||||||
| Role-based route guards (API) | ✅ | ✅ | — | 🧪 | ✅ | BE `middlewares/auth.ts:83` | — |
| Ownership checks on authoring | ✅ | ✅ | — | 🧪 | ✅ | BE `section/subsection.controller.ts` | — |
| Role-based route guards (FE) | — | — | ❌ (unused prop) | — | 🟡 | FE `routes/index.tsx` | Low |
| Fine-grained permissions | ❌ | ❌ | ❌ | — | ❌ | — | Medium |
| MODERATOR / SUPPORT roles | 📐 | ❌ | ❌ | — | 📐 | BE `schema.prisma:630` | Medium |
| **Catalog** |||||||
| List published courses | ✅ | ✅ | ✅ | 🧪 | ✅ | BE `course.controller.ts:106`; FE `CourseListing.tsx` | — |
| Search / level filter | ✅ | ✅ | ✅ | — | ✅ (ILIKE) | same | Medium (validation, index) |
| Tag / subject filter | ✅ | ✅ | ❌ | — | 🟡 | BE `course.controller.ts:132-145` | Low |
| Tag / subject management | ✅ | ❌ | ❌ | — | 📐 | — | Low |
| Course detail + curriculum | ✅ | ✅ | ✅ | 🧪 | 🟡 (order undefined, content leak) | BE `course.controller.ts:261` | **Critical** (SEC-02) |
| Featured courses | ✅ | ✅ (instructor-writable) | 🟡 | — | 🟡 | BE `course.controller.ts:18` | High (SEC-05) |
| Private / unlisted courses | 📐 (`isPrivate`) | ❌ (ignored) | ❌ | — | 📐 | — | Low |
| Reviews & ratings | ✅ | 🟡 (read in detail) | ❌ | — | 📐 | BE `course.controller.ts:281` | Medium |
| **Authoring** |||||||
| Create course | ✅ | ✅ | ✅ | 🧪 | ✅ | FE `pages/instructor/CreateCourse.tsx` | — |
| Edit course details | ✅ | ✅ | ❌ | — | 🟡 | `useUpdateCourse` unused | High |
| Add / delete section | ✅ | ✅ | ✅ | 🧪 (add) | 🟡 (order: 0) | FE `CourseEditor.tsx:40` | High |
| Add / delete lesson | ✅ | ✅ | ✅ | 🧪 (add) | 🟡 (no URL validation) | BE `subsection.controller.ts` | **Critical** (SEC-01) |
| Edit / reorder section & lesson | ✅ | ✅ (edit) / ❌ (reorder) | ❌ | — | 🟡 | — | High |
| Publish / unpublish | ✅ | ✅ (toggle) | ✅ | 🧪 | ✅ | BE `course.controller.ts:206` | Low |
| Review / approval workflow | 📐 (`CourseStatus.REVIEW`) | ❌ | ❌ | — | 📐 | — | High |
| Archive / delete course | 📐 (`archivedAt`) | ❌ | ❌ | — | ❌ | — | Medium |
| Media upload | ❌ | ❌ | ❌ | — | ❌ | — | High (before paid) |
| Course resources / downloads | 📐 | ❌ | ❌ | — | 📐 | — | Low |
| Announcements | 📐 | ❌ | ❌ | — | 📐 | — | Low |
| **Learning** |||||||
| Free enrollment | ✅ | ✅ | ✅ | 🧪 | ✅ | BE `enrollment.controller.ts:5` | — |
| Paid enrollment | 🟡 (`paymentId`) | ❌ (402) | 🟡 ("coming soon") | 🧪 (402) | ❌ | — | High |
| My enrollments | ✅ | ✅ | ✅ | 🧪 | ✅ | FE `dashboard/components/Courses.tsx` | — |
| Video lessons (YouTube / direct) | ✅ | ✅ | ✅ | — | 🟡 (XSS) | FE `CoursePlayer.tsx` | **Critical** |
| Document / audio / other lessons | ✅ | ✅ | ❌ (rendered as video) | — | 🟡 | FE `CoursePlayer.tsx:252` | High |
| Mark complete + % | ✅ | ✅ | ✅ | 🧪 | ✅ | BE `progress.controller.ts` | — |
| Course completion state | 📐 (`completedAt`, `COMPLETED`) | ❌ | ❌ | — | ❌ | — | Medium |
| Resume last lesson | 📐 (`lastAccessed`) | 🟡 | ❌ | — | 🟡 | — | Low |
| Time spent | 📐 (`timeSpent`) | 🟡 (always 0) | ❌ | — | 📐 | — | Low |
| Notes / bookmarks | 📐 | ❌ | ❌ | — | 📐 | — | Low |
| **Assessments** |||||||
| Quizzes / questions / attempts | 📐 | ❌ | ❌ | — | 📐 | BE `schema.prisma:185-236` | Medium |
| Assignments / submissions / grading | 📐 | ❌ | 🎨 (unrouted `Assignments.tsx`) | — | 📐 | FE `dashboard/components/Assignments.tsx` | Medium |
| Grades page | — | ❌ | "coming soon" | — | ❌ | FE `routes/index.tsx:50` | Medium |
| **Certificates & gamification** |||||||
| Certificates | 📐 | ❌ | 🎨 (CompletedTab mock) | — | 📐 | — | Medium |
| Achievements | 📐 | ❌ | ❌ | — | 📐 | — | Low |
| **Commerce** |||||||
| Checkout / payment gateway | ❌ | ❌ | ❌ | — | ❌ | — | High |
| Subscriptions / coupons / refunds / invoices | ❌ / 📐 (`REFUNDED`) | ❌ | ❌ | — | ❌ | — | Medium |
| Instructor payouts (bank info) | ❌ | ❌ | 🎨 (`BankInformation.tsx`) | — | 🎨 | — | Medium |
| Saved payment methods | ❌ | ❌ | 🎨 (`PaymentMethod.tsx`) | — | 🎨 | — | Never store cards; use provider vault |
| **Communication** |||||||
| Email (transactional) | ❌ | ❌ | ❌ | — | ❌ | — | High |
| In-app notifications | 📐 | ❌ | 🎨 (bell, settings tab) | — | 📐 | FE `components/ui/header.tsx` | Medium |
| Push notifications | 📐 (`DeviceToken`) | ❌ | ❌ | — | 📐 | — | Low |
| Discussions / Q&A | 📐 | ❌ | ❌ | — | 📐 | — | Low |
| Messages | — | ❌ | "coming soon" | — | ❌ | — | Low |
| Support tickets | 📐 | ❌ | ❌ | — | 📐 | — | Low |
| **Profile & settings** |||||||
| Profile, address, notifications prefs | 📐 (`Profile`) | ❌ | 🎨 | — | 🎨 | FE `dashboard/components/{Profile,Address,Notification}.tsx` | Medium |
| **Dashboards** |||||||
| Student overview | ✅ | ✅ | ✅ | — | ✅ | FE `Overview.tsx:55` | — |
| Instructor overview | ✅ | ✅ | ✅ | — | ✅ | FE `Overview.tsx:146` | — |
| Instructor "Students" page | — | ❌ | "coming soon" | — | ❌ | — | Medium |
| Schedule / calendar | — | ❌ | "coming soon" | — | ❌ | — | Low |
| Parent dashboard | — | ❌ | stub, unrouted | — | ❌ | FE `pages/dashboard/parent/*` | Decision |
| Admin console | — | 🟡 (bypass only) | ❌ | — | ❌ | — | High |
| **Analytics** |||||||
| Course analytics | 📐 | ❌ | ❌ | — | 📐 | — | Medium |
| Platform KPIs | ❌ | ❌ | ❌ | — | ❌ | — | Medium |
| **Platform** |||||||
| Health check | — | ✅ (no DB check) | — | — | 🟡 | BE `app.ts:39` | Medium |
| API docs | — | 🟡 (hand-written) | — | — | 🟡 | BE `docs/API.md` | Medium |
| Observability | ❌ | ❌ | ❌ | — | ❌ | — | High |
| i18n / timezones | 📐 (`preferredLanguage`, `timezone`) | ❌ | ❌ | — | 📐 | — | Low |
| Accessibility | — | — | 🟡 (Radix primitives only) | — | 🟡 | — | Medium |
| Multi-tenancy | ❌ | ❌ | ❌ | — | ❌ | — | Decision |
