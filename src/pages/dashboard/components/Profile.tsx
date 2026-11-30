import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Loader2, User } from 'lucide-react';
import { toast } from 'sonner';
import { ApiError } from '@/lib/api';
import { changedFields } from '@/lib/changes';
import { useAccount, useUpdateProfile, type ProfileInput } from '@/hooks/queries/use-account';

const inputClass =
  'w-full rounded-md border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50';

type Form = { firstName: string; lastName: string; bio: string; avatar: string };

// Saved to the API (PATCH /api/account/profile). Replaces the earlier form, whose
// fields were only kept in the page and never saved (BUG-09).
const Profile = () => {
  const { data: user, isLoading, isError, refetch } = useAccount();
  const { mutate, isPending } = useUpdateProfile();
  const [form, setForm] = useState<Form>({ firstName: '', lastName: '', bio: '', avatar: '' });
  const [error, setError] = useState('');

  const initial: Form | null = user
    ? { firstName: user.firstName, lastName: user.lastName, bio: user.bio ?? '', avatar: user.avatar ?? '' }
    : null;

  useEffect(() => {
    if (user) setForm({ firstName: user.firstName, lastName: user.lastName, bio: user.bio ?? '', avatar: user.avatar ?? '' });
  }, [user]);

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!initial) return;
    setError('');
    const trimmed: Form = { firstName: form.firstName.trim(), lastName: form.lastName.trim(), bio: form.bio.trim(), avatar: form.avatar.trim() };
    const data = changedFields(initial, trimmed) as ProfileInput;
    if (Object.keys(data).length === 0) return toast.info('Nothing to save.');
    mutate(data, {
      onSuccess: () => toast.success('Profile saved'),
      onError: (err) => setError(err instanceof ApiError ? err.errors[0]?.message ?? err.message : 'Could not save your profile.'),
    });
  }

  const set = (key: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="p-6">
      <h2 className="text-xl font-semibold mb-1">Profile</h2>
      <p className="text-sm text-gray-500 mb-6">How you appear to teachers, learners and organisations.</p>

      {isLoading && (
        <p className="flex items-center gap-2 text-sm text-gray-500" role="status">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading your profile…
        </p>
      )}
      {isError && (
        <p className="text-sm text-red-600" role="alert">
          Couldn&apos;t load your profile.{' '}
          <button type="button" className="underline" onClick={() => refetch()}>Try again</button>
        </p>
      )}

      {user && (
        <form onSubmit={save} className="max-w-xl space-y-4">
          <div className="flex items-center gap-4">
            {form.avatar.startsWith('https://') ? (
              <img src={form.avatar} alt="" className="h-16 w-16 rounded-full object-cover bg-gray-100" referrerPolicy="no-referrer" />
            ) : (
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gray-100" aria-hidden="true">
                <User className="h-7 w-7 text-gray-400" />
              </span>
            )}
            <div className="text-sm text-gray-600">
              <p className="font-medium text-gray-900">{user.email}</p>
              <p>Your email is used to sign in; it isn&apos;t shown to others.</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-first" className="block text-sm font-medium mb-1">First name</label>
              <input id="profile-first" className={inputClass} required minLength={2} maxLength={50} value={form.firstName} onChange={set('firstName')} />
            </div>
            <div>
              <label htmlFor="profile-last" className="block text-sm font-medium mb-1">Last name</label>
              <input id="profile-last" className={inputClass} required minLength={2} maxLength={50} value={form.lastName} onChange={set('lastName')} />
            </div>
          </div>

          <div>
            <label htmlFor="profile-bio" className="block text-sm font-medium mb-1">Bio <span className="font-normal text-gray-400">(optional)</span></label>
            <textarea id="profile-bio" className={inputClass} rows={4} maxLength={1000} value={form.bio} onChange={set('bio')} placeholder="A sentence or two about you" />
          </div>

          <div>
            <label htmlFor="profile-avatar" className="block text-sm font-medium mb-1">Profile picture link <span className="font-normal text-gray-400">(optional)</span></label>
            <input id="profile-avatar" type="url" className={inputClass} value={form.avatar} onChange={set('avatar')} placeholder="https://…" aria-describedby="profile-avatar-help" />
            <p id="profile-avatar-help" className="mt-1 text-xs text-gray-500">An https link to an image. Leave empty to remove it.</p>
          </div>

          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

          <button type="submit" disabled={isPending} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-50">
            {isPending ? 'Saving…' : 'Save profile'}
          </button>
        </form>
      )}
    </motion.div>
  );
};

export default Profile;
