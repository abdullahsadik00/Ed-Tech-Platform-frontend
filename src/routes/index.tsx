import { lazy } from 'react';
import { createRoutesFromElements, Route } from 'react-router-dom';
import Landing from '@/pages/Landing/Landing';
import { ProtectedRoute } from './protectedRoute';
import { ComingSoon } from './ComingSoon';
import { RootLayout } from './PageLoading';

// Route-level code splitting: the landing page ships on its own, and each area
// (auth, catalog, player, dashboards, course builder, admin) loads when first visited.
const LoginPage = lazy(() => import('@/pages/auth/Login'));
const SignupPage = lazy(() => import('@/pages/auth/Signup'));
const ForgotPasswordPage = lazy(() => import('@/pages/auth/ForgotPassword'));
const ResetPasswordPage = lazy(() => import('@/pages/auth/ResetPassword'));
const VerifyEmailPage = lazy(() => import('@/pages/auth/VerifyEmail'));
const AcceptInvitePage = lazy(() => import('@/pages/invite/AcceptInvite'));
const Unauthorized = lazy(() => import('@/pages/Unauthorized'));
const PrivacyPage = lazy(() => import('@/pages/legal/Privacy'));
const TermsPage = lazy(() => import('@/pages/legal/Terms'));
const CourseListing = lazy(() => import('@/pages/courses/CourseListing'));
const CourseDetail = lazy(() => import('@/pages/courses/CourseDetail'));
const CreateCourse = lazy(() => import('@/pages/instructor/CreateCourse'));
const CourseEditor = lazy(() => import('@/pages/instructor/CourseEditor'));
const CourseLearners = lazy(() => import('@/pages/instructor/CourseLearners'));
const CoachingPage = lazy(() => import('@/pages/Coaching/Coaching'));
const CoursePlayer = lazy(() => import('@/pages/learn/CoursePlayer'));
const ApplyToTeach = lazy(() => import('@/pages/teach/ApplyToTeach'));
const AdminApplications = lazy(() => import('@/pages/admin/AdminApplications'));
const AdminOrganizations = lazy(() => import('@/pages/admin/AdminOrganizations'));
const OrgMembers = lazy(() => import('@/pages/org/OrgMembers'));
const DashboardLayout = lazy(() => import('@/pages/dashboard/DashboardLayout'));
const StudentDashboard = lazy(() => import('@/pages/dashboard/student/student.dashboard'));
const TeacherDashboard = lazy(() => import('@/pages/dashboard/teacher/teacher.dashboard'));
const Setting = lazy(() => import('@/pages/dashboard/components/Setting'));
const Overview = lazy(() => import('@/pages/dashboard/components/Overview').then((m) => ({ default: m.Overview })));
const Courses = lazy(() => import('@/pages/dashboard/components/Courses').then((m) => ({ default: m.Courses })));

// Role guards decide what navigation shows; the API enforces permissions on every
// request regardless (CLAUDE.md §6, SEC-14).
export const routes = createRoutesFromElements(
  <Route element={<RootLayout />}>
    {/* Public routes */}
    <Route path="/" element={<Landing />} />
    <Route path="/login" element={<LoginPage />} />
    <Route path="/signup" element={<SignupPage />} />
    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
    <Route path="/reset-password" element={<ResetPasswordPage />} />
    <Route path="/verify-email" element={<VerifyEmailPage />} />
    <Route path="/invite" element={<AcceptInvitePage />} />
    <Route path="/unauthorized" element={<Unauthorized />} />
    <Route path="/coaching" element={<CoachingPage />} />
    <Route path="/privacy" element={<PrivacyPage />} />
    <Route path="/terms" element={<TermsPage />} />
    <Route path="/courses" element={<CourseListing />} />
    <Route path="/courses/:id" element={<CourseDetail />} />

    {/* Full-screen player: any signed-in user (enrollment is checked by the API) */}
    <Route element={<ProtectedRoute />}>
      <Route path="/learn/:courseId" element={<CoursePlayer />} />
    </Route>

    {/* Dashboard routes */}
    <Route element={<DashboardLayout />}>
      <Route element={<ProtectedRoute allowedRoles={['student', 'parent', 'admin']} />}>
        <Route path="/student" element={<StudentDashboard />}>
          <Route index element={<Overview />} />
          <Route path="courses" element={<Courses />} />
          <Route path="teach" element={<ApplyToTeach />} />
          <Route path="assignments" element={<ComingSoon label="Assignments" />} />
          <Route path="schedule" element={<ComingSoon label="Schedule" />} />
          <Route path="grades" element={<ComingSoon label="Grades" />} />
          <Route path="calendar" element={<ComingSoon label="Calendar" />} />
          <Route path="messages" element={<ComingSoon label="Messages" />} />
          <Route path="resources" element={<ComingSoon label="Resources" />} />
          <Route path="settings" element={<Setting />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['teacher', 'admin']} />}>
        <Route path="/teacher" element={<TeacherDashboard />}>
          <Route index element={<Overview />} />
          <Route path="courses" element={<Courses />} />
          <Route path="courses/new" element={<CreateCourse />} />
          <Route path="courses/:id/edit" element={<CourseEditor />} />
          <Route path="courses/:id/learners" element={<CourseLearners />} />
          <Route path="assignments" element={<ComingSoon label="Assignments" />} />
          <Route path="schedule" element={<ComingSoon label="Schedule" />} />
          <Route path="students" element={<ComingSoon label="Students" />} />
          {/* Org owners/admins; the API enforces the org role */}
          <Route path="members" element={<OrgMembers />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
        <Route path="/admin" element={<AdminApplications />} />
        <Route path="/admin/organizations" element={<AdminOrganizations />} />
      </Route>
    </Route>
  </Route>
);
