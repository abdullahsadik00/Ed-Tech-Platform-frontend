import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { ApiError } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';
import { useApplyToTeach, useMyApplication } from '@/hooks/queries/use-instructor-applications';

const STATUS_COPY = {
  PENDING: { title: 'Your application is under review', tone: 'bg-amber-50 border-amber-200 text-amber-900' },
  APPROVED: { title: 'You’re approved to teach', tone: 'bg-emerald-50 border-emerald-200 text-emerald-900' },
  REJECTED: { title: 'Your application wasn’t approved this time', tone: 'bg-gray-50 border-gray-200 text-gray-800' },
} as const;

/** "Teach on EdTech": apply to become an instructor and follow the review (SEC-05). */
export default function ApplyToTeach() {
  const { data, isLoading, isError } = useMyApplication();
  const { mutate: apply, isPending } = useApplyToTeach();
  const [motivation, setMotivation] = useState('');
  const [expertise, setExpertise] = useState('');
  const [error, setError] = useState('');

  const application = data?.data ?? null;
  const canApply = !application || application.status === 'REJECTED';
  const { user, hydrate } = useAuth();

  // Once approved, the server already treats the user as an instructor; refresh the
  // locally cached role so the instructor dashboard appears without signing out.
  const approvedButStale = application?.status === 'APPROVED' && user?.role === 'student';
  useEffect(() => {
    if (approvedButStale) hydrate();
  }, [approvedButStale, hydrate]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    apply(
      { motivation, expertise: expertise || undefined },
      {
        onSuccess: () => toast.success('Application sent. We’ll review it soon.'),
        onError: (err) => setError(err instanceof ApiError ? err.errors[0]?.message ?? err.message : 'Could not send your application.'),
      }
    );
  }

  if (isLoading) return <Skeleton className="h-48 w-full max-w-2xl" />;
  if (isError) return <p role="alert" className="text-sm text-red-600">Couldn&apos;t load your application. Please refresh.</p>;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Teach on EdTech</h1>
        <p className="text-sm text-gray-500 mt-1">
          Instructors are reviewed by our team before they can publish courses.
        </p>
      </div>

      {application && (
        <div className={`rounded-lg border p-4 text-sm ${STATUS_COPY[application.status].tone}`} role="status">
          <p className="font-medium">{STATUS_COPY[application.status].title}</p>
          <p className="mt-1 opacity-80">Submitted {new Date(application.createdAt).toLocaleDateString()}</p>
          {application.status === 'APPROVED' && user?.role === 'teacher' && (
            <p className="mt-2"><Link to="/teacher" className="font-medium underline">Open the instructor dashboard</Link></p>
          )}
          {application.reviewNote && <p className="mt-2"><span className="font-medium">Reviewer note:</span> {application.reviewNote}</p>}
        </div>
      )}

      {canApply && (
        <form onSubmit={submit} className="space-y-4 bg-white rounded-lg border p-5">
          {error && <p role="alert" className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded">{error}</p>}
          <div>
            <label htmlFor="motivation" className="block text-sm font-medium mb-1">What would you like to teach, and why?</label>
            <Textarea id="motivation" required minLength={20} maxLength={2000} rows={5}
              value={motivation} onChange={(e) => setMotivation(e.target.value)} />
            <p className="text-xs text-gray-400 mt-1">At least 20 characters.</p>
          </div>
          <div>
            <label htmlFor="expertise" className="block text-sm font-medium mb-1">Relevant experience or links (optional)</label>
            <Textarea id="expertise" maxLength={500} rows={2} value={expertise} onChange={(e) => setExpertise(e.target.value)} />
          </div>
          <Button type="submit" disabled={isPending}>{isPending ? 'Sending…' : 'Send application'}</Button>
        </form>
      )}
    </div>
  );
}
