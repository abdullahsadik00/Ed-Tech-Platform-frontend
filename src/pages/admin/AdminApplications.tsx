import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiError } from '@/lib/api';
import {
  useAdminApplications,
  useReviewApplication,
  type AdminApplication,
  type ApplicationStatus,
} from '@/hooks/queries/use-instructor-applications';

const TABS: ApplicationStatus[] = ['PENDING', 'APPROVED', 'REJECTED'];

function ApplicationCard({ application }: { application: AdminApplication }) {
  const { mutate: review, isPending } = useReviewApplication();
  const [note, setNote] = useState('');
  const { user } = application;

  function decide(decision: 'approve' | 'reject') {
    review(
      { id: application.id, decision, note: note || undefined },
      {
        onSuccess: () => toast.success(decision === 'approve' ? `${user.firstName} can now create courses.` : 'Application rejected.'),
        onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Could not save the decision.'),
      }
    );
  }

  return (
    <li className="bg-white rounded-lg border p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-medium text-gray-900">{user.firstName} {user.lastName}</p>
          <p className="text-xs text-gray-500">
            {user.email} · {user.isEmailVerified ? 'email verified' : 'email not verified'} · applied{' '}
            {new Date(application.createdAt).toLocaleDateString()}
          </p>
        </div>
        <Badge variant={application.status === 'PENDING' ? 'secondary' : 'outline'}>{application.status.toLowerCase()}</Badge>
      </div>
      <p className="text-sm text-gray-700 whitespace-pre-line">{application.motivation}</p>
      {application.expertise && <p className="text-sm text-gray-500 whitespace-pre-line">{application.expertise}</p>}

      {application.status === 'PENDING' ? (
        <div className="flex flex-col sm:flex-row gap-2">
          <label className="sr-only" htmlFor={`note-${application.id}`}>Note to the applicant</label>
          <input id={`note-${application.id}`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000}
            placeholder="Optional note to the applicant" className="flex-1 border rounded-md px-3 py-1.5 text-sm" />
          <Button size="sm" disabled={isPending} onClick={() => decide('approve')}>Approve</Button>
          <Button size="sm" variant="outline" disabled={isPending} onClick={() => decide('reject')}>Reject</Button>
        </div>
      ) : (
        <p className="text-xs text-gray-500">
          {application.status === 'APPROVED' ? 'Approved' : 'Rejected'}
          {application.reviewedBy && ` by ${application.reviewedBy.firstName} ${application.reviewedBy.lastName}`}
          {application.reviewedAt && ` on ${new Date(application.reviewedAt).toLocaleDateString()}`}
          {application.reviewNote && ` · “${application.reviewNote}”`}
        </p>
      )}
    </li>
  );
}

/** Admin queue for instructor applications (SEC-05). */
export default function AdminApplications() {
  const [status, setStatus] = useState<ApplicationStatus>('PENDING');
  const [page, setPage] = useState(1);
  const { data, isLoading, isError } = useAdminApplications(status, page);
  const items = data?.data.items ?? [];
  const pagination = data?.data.pagination;

  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Instructor applications</h1>
        <p className="text-sm text-gray-500 mt-1">Approving an application lets the person create and publish courses.</p>
      </div>

      <div className="flex gap-2" role="tablist" aria-label="Application status">
        {TABS.map((tab) => (
          <Button key={tab} role="tab" aria-selected={status === tab} size="sm" variant={status === tab ? 'default' : 'outline'}
            onClick={() => { setStatus(tab); setPage(1); }}>
            {tab.charAt(0) + tab.slice(1).toLowerCase()}
          </Button>
        ))}
      </div>

      {isLoading && <Skeleton className="h-32 w-full" />}
      {isError && <p role="alert" className="text-sm text-red-600">Couldn&apos;t load applications. Please refresh.</p>}
      {!isLoading && !isError && items.length === 0 && (
        <p className="text-sm text-gray-500 py-8 text-center border-2 border-dashed rounded-lg">No {status.toLowerCase()} applications.</p>
      )}

      <ul className="space-y-3">
        {items.map((a) => <ApplicationCard key={a.id} application={a} />)}
      </ul>

      {pagination && pagination.pages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
          <span className="text-gray-500">Page {pagination.page} of {pagination.pages}</span>
          <Button size="sm" variant="outline" disabled={page >= pagination.pages} onClick={() => setPage((p) => p + 1)}>Next</Button>
        </div>
      )}
    </div>
  );
}
