import { createRoutesFromElements, Route } from 'react-router-dom';
import TeacherDashboard from '@/pages/dashboard/teacher/teacher.dashboard';
import StudentDashboard from '@/pages/dashboard/student/student.dashboard';
import Landing from '@/pages/Landing/Landing';
import LoginPage from '@/pages/auth/Login';
import SignupPage from '@/pages/auth/Signup';
import ForgotPasswordPage from '@/pages/auth/ForgotPassword';
import ResetPasswordPage from '@/pages/auth/ResetPassword';
import VerifyEmailPage from '@/pages/auth/VerifyEmail';
import AcceptInvitePage from '@/pages/invite/AcceptInvite';
import Unauthorized from '@/pages/Unauthorized';
import CourseListing from '@/pages/courses/CourseListing';
import CourseDetail from '@/pages/courses/CourseDetail';
import CreateCourse from '@/pages/instructor/CreateCourse';
import CourseEditor from '@/pages/instructor/CourseEditor';
import CoursePlayer from '@/pages/learn/CoursePlayer';
import ApplyToTeach from '@/pages/teach/ApplyToTeach';
import AdminApplications from '@/pages/admin/AdminApplications';
import AdminOrganizations from '@/pages/admin/AdminOrganizations';
import OrgMembers from '@/pages/org/OrgMembers';
import { ProtectedRoute } from './protectedRoute';
import { ComingSoon } from './ComingSoon';
import DashboardLayout from '@/pages/dashboard/DashboardLayout';
import { Overview } from '@/pages/dashboard/components/Overview';
import { Courses } from '@/pages/dashboard/components/Courses';
import Setting from '@/pages/dashboard/components/Setting';

// Role guards decide what navigation shows; the API enforces permissions on every
// request regardless (CLAUDE.md §6, SEC-14).
export const routes = createRoutesFromElements(
  <Route>
    {/* Public routes */}
    <Route path="/" element={<Landing />} />
    <Route path="/login" element={<LoginPage />} />
    <Route path="/signup" element={<SignupPage />} />
    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
    <Route path="/reset-password" element={<ResetPasswordPage />} />
    <Route path="/verify-email" element={<VerifyEmailPage />} />
    <Route path="/invite" element={<AcceptInvitePage />} />
    <Route path="/unauthorized" element={<Unauthorized />} />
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
