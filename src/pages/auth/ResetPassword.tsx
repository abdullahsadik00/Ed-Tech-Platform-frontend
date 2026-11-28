import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api, ApiError } from '@/lib/api';
import { AuthCard, FormMessage, inputClass, primaryButtonClass } from './AuthCard';
import { useTokenFromUrl } from './useTokenFromUrl';

export default function ResetPasswordPage() {
  const token = useTokenFromUrl();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (password !== confirm) return setError('The passwords don’t match.');
    setSaving(true);
    try {
      await api.post('/api/auth/reset-password', { token, password });
      toast.success('Password reset. Please sign in with your new password.');
      navigate('/login', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.errors[0]?.message ?? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  if (!token) {
    return (
      <AuthCard title="Reset your password">
        <FormMessage kind="error">This reset link is incomplete. Please request a new one.</FormMessage>
        <p className="text-center text-sm"><Link to="/forgot-password" className="text-primary font-medium hover:underline">Request a new link</Link></p>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Choose a new password">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <FormMessage kind="error">{error}</FormMessage>}
        <div>
          <label htmlFor="password" className="block text-sm font-medium mb-1">New password</label>
          <input id="password" type="password" required minLength={10} maxLength={72} autoComplete="new-password"
            value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 10 characters" className={inputClass} />
        </div>
        <div>
          <label htmlFor="confirm" className="block text-sm font-medium mb-1">Confirm new password</label>
          <input id="confirm" type="password" required autoComplete="new-password"
            value={confirm} onChange={(e) => setConfirm(e.target.value)} className={inputClass} />
        </div>
        <button type="submit" disabled={saving} className={primaryButtonClass}>
          {saving ? 'Saving…' : 'Reset password'}
        </button>
      </form>
      <p className="text-center text-xs text-gray-500">Resetting signs you out on every device.</p>
    </AuthCard>
  );
}
