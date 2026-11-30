import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';
import { useOrg, type OrgRole } from '@/hooks/use-org';
import { useInvitationPreview } from '@/hooks/queries/use-organizations';
import { effectiveRole } from '@/lib/effective-role';
import { homeFor } from '@/lib/redirect';
import { AuthCard, FormMessage, primaryButtonClass } from '@/pages/auth/AuthCard';
import { useTokenFromUrl } from '@/pages/auth/useTokenFromUrl';

const ROLE_LABEL: Record<OrgRole, string> = { ORG_OWNER: 'an owner', ORG_ADMIN: 'an admin', TEACHER: 'a teacher', LEARNER: 'a learner' };

/**
 * /invite?token=: shows who invited you to which organisation, then accepts the
 * invitation once you're signed in with the invited email address.
 */
export default function AcceptInvitePage() {
  const token = useTokenFromUrl();
  const { user, status, logout } = useAuth();
  const select = useOrg((s) => s.select);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const preview = useInvitationPreview(token);
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState('');

  const invite = preview.data?.data;
  const sameEmail = !!user && !!invite && user.email.toLowerCase() === invite.email;

  async function accept() {
    if (!token || !user) return;
    setError('');
    setAccepting(true);
    try {
      const res = await api.post<{ data: { organization: { id: number; name: string }; role: OrgRole } }>('/api/invitations/accept', { token });
      const { organization, role } = res.data;
      await queryClient.cancelQueries();
      queryClient.clear();
      select({ id: organization.id, name: organization.name, role }, user.id);
      toast.success(`You've joined ${organization.name}.`);
      navigate(homeFor(effectiveRole(user.role, { id: organization.id, name: organization.name, role })), { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not accept the invitation. Please try again.');
    } finally {
      setAccepting(false);
    }
  }

  if (!token) {
    return (
      <AuthCard title="Invitation">
        <FormMessage kind="error">This invitation link is incomplete. Ask whoever invited you to send it again.</FormMessage>
      </AuthCard>
    );
  }
  if (preview.isLoading || status === 'unknown') {
    return <AuthCard title="Invitation"><p role="status" className="text-center text-sm text-gray-500">Checking your invitation…</p></AuthCard>;
  }
  if (preview.isError || !invite) {
    return (
      <AuthCard title="Invitation">
        <FormMessage kind="error">
          {preview.error instanceof ApiError ? preview.error.message : 'This invitation could not be loaded.'}
        </FormMessage>
        <p className="text-center text-sm text-gray-500">Invitations expire after 7 days and work once. Ask for a new one if needed.</p>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={`Join ${invite.organization.name}`}>
      <p className="text-sm text-gray-600 text-center">
        You&apos;re invited to join <span className="font-medium text-gray-900">{invite.organization.name}</span> as {ROLE_LABEL[invite.role]}.
        This invitation is for <span className="font-medium text-gray-900">{invite.email}</span>.
      </p>
      {error && <FormMessage kind="error">{error}</FormMessage>}

      {!user && (
        <div className="space-y-2">
          <Link to="/signup" state={{ from: '/invite', email: invite.email }} className={`${primaryButtonClass} block text-center`}>
            Create an account with {invite.email}
          </Link>
          <Link to="/login" state={{ from: '/invite' }} className="block w-full border rounded-md py-2 text-center text-sm font-medium hover:bg-gray-50">
            I already have an account
          </Link>
        </div>
      )}

      {user && sameEmail && (
        <button type="button" onClick={accept} disabled={accepting} className={primaryButtonClass}>
          {accepting ? 'Joining…' : `Join ${invite.organization.name}`}
        </button>
      )}

      {user && !sameEmail && (
        <div className="space-y-3">
          <FormMessage kind="error">
            You&apos;re signed in as {user.email}. Sign in with {invite.email} to accept this invitation.
          </FormMessage>
          <button type="button" className="w-full border rounded-md py-2 text-sm font-medium hover:bg-gray-50"
            onClick={async () => { await logout(); navigate('/login', { state: { from: '/invite' } }); }}>
            Sign out and switch account
          </button>
        </div>
      )}
    </AuthCard>
  );
}
