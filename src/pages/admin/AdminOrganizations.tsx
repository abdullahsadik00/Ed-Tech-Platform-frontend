import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiError } from '@/lib/api';
import { useAdminOrganizations, useCreateOrganization, type OrganizationType } from '@/hooks/queries/use-organizations';

const TYPES: { value: OrganizationType; label: string }[] = [
  { value: 'SCHOOL', label: 'School' },
  { value: 'UNIVERSITY', label: 'University' },
  { value: 'COMPANY', label: 'Company' },
  { value: 'TRAINING_PROVIDER', label: 'Training provider' },
  { value: 'OTHER', label: 'Other' },
];
const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 60);

/** Platform admins create organisations and assign their first owner. */
export default function AdminOrganizations() {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError } = useAdminOrganizations(page);
  const create = useCreateOrganization();
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [type, setType] = useState<OrganizationType>('SCHOOL');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [error, setError] = useState('');
  const pagination = data?.data.pagination;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    create.mutate(
      { name, slug: slug || slugify(name), type, ownerEmail },
      {
        onSuccess: () => { toast.success(`${name} created.`); setName(''); setSlug(''); setOwnerEmail(''); },
        onError: (err) => setError(err instanceof ApiError ? err.errors[0]?.message ?? err.message : 'Could not create the organization.'),
      }
    );
  }

  const input = 'w-full border rounded-md px-3 py-1.5 text-sm';
  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Organizations</h1>
        <p className="text-sm text-gray-500 mt-1">Each organization&apos;s courses, members and enrollments are private to it.</p>
      </div>

      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2 bg-white border rounded-lg p-4">
        {error && <p role="alert" className="sm:col-span-2 text-sm text-red-600 bg-red-50 px-3 py-2 rounded">{error}</p>}
        <div><label htmlFor="org-name" className="block text-sm font-medium mb-1">Name</label>
          <input id="org-name" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} className={input} /></div>
        <div><label htmlFor="org-slug" className="block text-sm font-medium mb-1">Slug</label>
          <input id="org-slug" value={slug} placeholder={slugify(name) || 'alpha-school'} onChange={(e) => setSlug(e.target.value)} className={input} /></div>
        <div><label htmlFor="org-type" className="block text-sm font-medium mb-1">Type</label>
          <select id="org-type" value={type} onChange={(e) => setType(e.target.value as OrganizationType)} className={input}>
            {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select></div>
        <div><label htmlFor="org-owner" className="block text-sm font-medium mb-1">Owner&apos;s email</label>
          <input id="org-owner" type="email" required value={ownerEmail} onChange={(e) => setOwnerEmail(e.target.value)} className={input} /></div>
        <div className="sm:col-span-2"><Button type="submit" size="sm" disabled={create.isPending}>{create.isPending ? 'Creating…' : 'Create organization'}</Button></div>
      </form>

      {isLoading && <Skeleton className="h-32 w-full" />}
      {isError && <p role="alert" className="text-sm text-red-600">Couldn&apos;t load organizations. Please refresh.</p>}
      {data && data.data.items.length === 0 && <p className="text-sm text-gray-500 text-center py-6 border-2 border-dashed rounded-lg">No organizations yet.</p>}
      <ul className="divide-y bg-white border rounded-lg">
        {data?.data.items.map((o) => (
          <li key={o.id} className="flex items-center gap-3 px-4 py-3 text-sm">
            <span className="flex-1 font-medium text-gray-900">{o.name} <span className="text-xs text-gray-400 font-normal">/{o.slug}</span></span>
            <span className="text-xs text-gray-500">{TYPES.find((t) => t.value === o.type)?.label}</span>
            <span className="text-xs text-gray-500">{o._count.memberships} members · {o._count.courses} courses</span>
          </li>
        ))}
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
