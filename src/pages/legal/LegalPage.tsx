import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { LEGAL_DRAFT, LEGAL_VERSION } from '@/config/legal';
import { site } from '@/config/site';

/** Shared layout for the privacy policy and the terms. */
export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="min-h-screen bg-white">
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <Link to="/" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {site.name}
        </Link>
        <h1 className="mt-6 text-3xl font-bold text-gray-900">{title}</h1>
        <p className="mt-2 text-sm text-gray-500">Version {LEGAL_VERSION}</p>
        {LEGAL_DRAFT && (
          <p role="note" className="mt-6 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <strong>Draft, needs legal review.</strong> This text describes what the software actually does today.
            It hasn&apos;t been reviewed by a lawyer yet and may change before the platform takes real users.
          </p>
        )}
        <div className="legal mt-8 space-y-6 text-[15px] leading-7 text-gray-700 [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-gray-900 [&_li]:ml-5 [&_li]:list-disc [&_a]:text-blue-700 [&_a]:underline">
          {children}
        </div>
        <p className="mt-12 border-t pt-6 text-sm text-gray-500">
          See also: <Link className="underline" to="/privacy">Privacy policy</Link> ·{' '}
          <Link className="underline" to="/terms">Terms of service</Link>
        </p>
      </div>
    </main>
  );
}
