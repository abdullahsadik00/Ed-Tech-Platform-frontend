import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Download, Loader2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ApiError } from '@/lib/api';
import { downloadAccountExport, useDeleteAccount } from '@/hooks/queries/use-account';
import { useAuth } from '@/hooks/use-auth';

const inputClass =
  'w-full rounded-md border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50';

/** Your data: download a copy, or delete the account (SEC-17). */
const PrivacySettings = () => {
  const navigate = useNavigate();
  const [downloading, setDownloading] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const { mutate: deleteAccount, isPending: deleting } = useDeleteAccount();

  async function download() {
    setDownloading(true);
    try {
      await downloadAccountExport();
      toast.success('Your data is downloading');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Download failed');
    } finally {
      setDownloading(false);
    }
  }

  function remove(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    deleteAccount(
      { password, confirm },
      {
        onSuccess: () => {
          // Leave the signed-in area first, so the route guard doesn't send us to login.
          navigate('/', { replace: true });
          useAuth.getState().clear();
          toast.success('Your account has been deleted');
        },
        onError: (err) => setError(err instanceof ApiError ? err.errors[0]?.message ?? err.message : 'Could not delete your account.'),
      }
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="p-6 space-y-10">
      <section aria-labelledby="export-heading" className="max-w-xl">
        <h2 id="export-heading" className="text-xl font-semibold mb-1">Download your data</h2>
        <p className="text-sm text-gray-600 mb-4">
          A copy of everything we hold about you: your account, organisations, courses and progress, and sign-in
          history, as a JSON file. See the <Link to="/privacy" className="underline">privacy policy</Link> for details.
        </p>
        <button
          type="button"
          onClick={download}
          disabled={downloading}
          className="inline-flex items-center gap-2 rounded-md border border-gray-300 px-4 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
        >
          {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          Download my data
        </button>
      </section>

      <section aria-labelledby="delete-heading" className="max-w-xl rounded-lg border border-red-200 p-5">
        <h2 id="delete-heading" className="text-xl font-semibold text-red-700 mb-1">Delete my account</h2>
        <p className="text-sm text-gray-600 mb-3">This can&apos;t be undone. When you delete your account:</p>
        <ul className="mb-4 list-disc space-y-1 pl-5 text-sm text-gray-600">
          <li>your name, email, profile, sign-in history and notes are removed, and you&apos;re signed out everywhere;</li>
          <li>you leave every organisation;</li>
          <li>courses you published and your past enrolments stay, shown as &quot;Deleted user&quot;.</li>
        </ul>
        <p className="mb-4 text-sm text-gray-600">If you&apos;re the only owner of an organisation, make someone else an owner first.</p>
        <form onSubmit={remove} className="space-y-3">
          <div>
            <label htmlFor="delete-password" className="block text-sm font-medium mb-1">Your password</label>
            <input id="delete-password" type="password" autoComplete="current-password" required className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <div>
            <label htmlFor="delete-confirm" className="block text-sm font-medium mb-1">Type DELETE to confirm</label>
            <input id="delete-confirm" required autoComplete="off" className={inputClass} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </div>
          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
          <button
            type="submit"
            disabled={deleting || confirm !== 'DELETE' || !password}
            className="inline-flex items-center gap-2 rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
          >
            {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            Delete my account
          </button>
        </form>
      </section>
    </motion.div>
  );
};

export default PrivacySettings;
