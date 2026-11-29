import { Suspense, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarProvider,
  SidebarMenu,
} from '@/components/ui/sidebar';
import { Header } from '@/components/ui/header';
import { StudentMenu } from '@/components/dashboard/menu/StudentMenu';
import { TeacherMenu } from '@/components/dashboard/menu/TeacherMenu';
import { AdminMenu } from '@/components/dashboard/menu/AdminMenu';
import { useAuth } from '@/hooks/use-auth';
import { useEffectiveRole } from '@/hooks/use-effective-role';
import { api, ApiError } from '@/lib/api';
import { PageLoading } from '@/routes/PageLoading';

/** Prompts users who haven't confirmed their email yet, with a way to get a new link. */
function VerifyEmailBanner() {
  const [sending, setSending] = useState(false);

  async function resend() {
    setSending(true);
    try {
      await api.post('/api/auth/resend-verification');
      toast.success('Verification email sent. Check your inbox.');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not send the email. Please try again later.');
    } finally {
      setSending(false);
    }
  }

  return (
    <div role="status" className="bg-amber-50 border-b border-amber-200 px-6 py-2 text-sm text-amber-900 flex flex-wrap items-center gap-2">
      <span>Please confirm your email address.</span>
      <button type="button" onClick={resend} disabled={sending} className="font-medium underline disabled:opacity-50">
        {sending ? 'Sending…' : 'Resend the link'}
      </button>
    </div>
  );
}

const DashboardLayout = () => {
  const { user } = useAuth();
  const role = useEffectiveRole();

  const renderMenu = () => {
    switch (role) {
      case 'admin':
        return <AdminMenu />;
      case 'teacher':
        return <TeacherMenu />;
      default:
        return <StudentMenu />;
    }
  };

  return (
    <SidebarProvider>
      <div className="flex flex-1 h-screen overflow-hidden">
        <Sidebar>
          <SidebarHeader className="border-b px-4 py-3">
            <h2 className="text-xl font-bold">EdTech</h2>
            {user && (
              <p className="text-xs text-muted-foreground capitalize">{role}</p>
            )}
          </SidebarHeader>

          <SidebarContent>
            <SidebarMenu>
              {renderMenu()}
            </SidebarMenu>
          </SidebarContent>
        </Sidebar>

        <div className="flex flex-1 flex-col overflow-hidden">
          <Header />
          {user && !user.isEmailVerified && <VerifyEmailBanner />}
          <main className="flex-1 overflow-auto bg-[#f6f6f6]">
            <div className="container mx-auto p-6">
              {/* Pages load on demand; keep the sidebar and header while one loads. */}
              <Suspense fallback={<PageLoading />}>
                <Outlet />
              </Suspense>
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default DashboardLayout;
