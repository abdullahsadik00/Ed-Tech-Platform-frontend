import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiError } from '@/lib/api';
import { useOrg, type OrgRole } from '@/hooks/use-org';
import {
  useAddMember,
  useChangeMemberRole,
  useInvitations,
  useInvite,
  useMembers,
  useRevokeInvitation,
  useRevokeMember,
} from '@/hooks/queries/use-organizations';

const ROLES: { value: OrgRole; label: string }[] = [
  { value: 'LEARNER', label: 'Learner' },
  { value: 'TEACHER', label: 'Teacher' },
  { value: 'ORG_ADMIN', label: 'Admin' },
  { value: 'ORG_OWNER', label: 'Owner' },
];
const errorText = (err: unknown, fallback: string) =>
  err instanceof ApiError ? err.errors[0]?.message ?? err.message : fallback;

/** Members of the active organisation (owners and admins). The API enforces who may assign which role. */
export default function OrgMembers() {
  const { active } = useOrg();
  const { data, isLoading, isError } = useMembers(active?.id);
  const add = useAddMember(active?.id);
  const changeRole = useChangeMemberRole(active?.id);
  const revoke = useRevokeMember(active?.id);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<OrgRole>('LEARNER');
  const invitations = useInvitations(active?.id);
  const invite = useInvite(active?.id);
  const revokeInvite = useRevokeInvitation(active?.id);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<OrgRole>('LEARNER');
  const isOwner = active?.role === 'ORG_OWNER';
  const assignable = ROLES.filter((r) => isOwner || r.value === 'LEARNER' || r.value === 'TEACHER');

  if (!active) return <p className="text-sm text-gray-500">Choose an organization in the switcher to manage its members.</p>;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    add.mutate(
      { email, role },
      {
        onSuccess: () => { toast.success(`${email} added.`); setEmail(''); },
        onError: (err) => toast.error(errorText(err, 'Could not add this person.')),
      }
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Members of {active.name}</h1>
        <p className="text-sm text-gray-500 mt-1">Add people who already have an EdTech account, or invite anyone by email.</p>
      </div>

      <form onSubmit={submit} className="flex flex-col sm:flex-row gap-2 bg-white border rounded-lg p-4">
        <label htmlFor="member-email" className="sr-only">Email</label>
        <input id="member-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
          placeholder="person@example.com" className="flex-1 border rounded-md px-3 py-1.5 text-sm" />
        <label htmlFor="member-role" className="sr-only">Role</label>
        <select id="member-role" value={role} onChange={(e) => setRole(e.target.value as OrgRole)} className="border rounded-md px-2 py-1.5 text-sm">
          {assignable.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
        <Button type="submit" size="sm" disabled={add.isPending}>{add.isPending ? 'Adding…' : 'Add member'}</Button>
      </form>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          invite.mutate(
            { email: inviteEmail, role: inviteRole },
            {
              onSuccess: () => { toast.success(`Invitation sent to ${inviteEmail}.`); setInviteEmail(''); },
              onError: (err) => toast.error(errorText(err, 'Could not send the invitation.')),
            }
          );
        }}
        className="flex flex-col sm:flex-row gap-2 bg-white border rounded-lg p-4"
        aria-label="Invite by email"
      >
        <label htmlFor="invite-email" className="sr-only">Email to invite</label>
        <input id="invite-email" type="email" required value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)}
          placeholder="Invite by email (no account needed)" className="flex-1 border rounded-md px-3 py-1.5 text-sm" />
        <label htmlFor="invite-role" className="sr-only">Role for the invitation</label>
        <select id="invite-role" value={inviteRole} onChange={(e) => setInviteRole(e.target.value as OrgRole)} className="border rounded-md px-2 py-1.5 text-sm">
          {assignable.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
        <Button type="submit" size="sm" variant="outline" disabled={invite.isPending}>{invite.isPending ? 'Sending…' : 'Send invitation'}</Button>
      </form>

      {invitations.data && invitations.data.data.length > 0 && (
        <section aria-labelledby="pending-invites">
          <h2 id="pending-invites" className="text-sm font-semibold text-gray-700 mb-2">Pending invitations</h2>
          <ul className="divide-y bg-white border rounded-lg" data-testid="pending-invitations">
            {invitations.data.data.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5 text-sm">
                <span className="flex-1 min-w-[12rem]">{i.email}</span>
                <span className="text-xs text-gray-500">{ROLES.find((r) => r.value === i.role)?.label}</span>
                <span className="text-xs text-gray-400">expires {new Date(i.expiresAt).toLocaleDateString()}</span>
                <Button size="sm" variant="ghost" disabled={revokeInvite.isPending}
                  onClick={() => revokeInvite.mutate({ id: i.id }, {
                    onSuccess: () => toast.success('Invitation cancelled.'),
                    onError: (err) => toast.error(errorText(err, 'Could not cancel the invitation.')),
                  })}>
                  Cancel
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {isLoading && <Skeleton className="h-32 w-full" />}
      {isError && <p role="alert" className="text-sm text-red-600">Couldn&apos;t load members. Please refresh.</p>}
      <ul className="divide-y bg-white border rounded-lg">
        {data?.data.map((m) => (
          <li key={m.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <div className="flex-1 min-w-[12rem]">
              <p className="text-sm font-medium text-gray-900">{m.user.firstName} {m.user.lastName}</p>
              <p className="text-xs text-gray-500">{m.user.email}</p>
            </div>
            <label className="sr-only" htmlFor={`role-${m.id}`}>Role for {m.user.email}</label>
            <select id={`role-${m.id}`} value={m.role} disabled={changeRole.isPending}
              onChange={(e) => changeRole.mutate({ id: m.id, role: e.target.value as OrgRole }, {
                onSuccess: () => toast.success('Role updated.'),
                onError: (err) => toast.error(errorText(err, 'Could not change the role.')),
              })}
              className="border rounded-md px-2 py-1 text-sm">
              {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
            <Button size="sm" variant="outline" disabled={revoke.isPending}
              onClick={() => {
                if (!confirm(`Remove ${m.user.email} from ${active.name}?`)) return;
                revoke.mutate({ id: m.id }, {
                  onSuccess: () => toast.success('Member removed.'),
                  onError: (err) => toast.error(errorText(err, 'Could not remove this member.')),
                });
              }}>
              Remove
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
