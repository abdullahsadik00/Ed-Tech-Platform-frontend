import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '@/lib/api';
import { AuthCard, FormMessage, inputClass, primaryButtonClass } from './AuthCard';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setState('sending');
    try {
      await api.post('/api/auth/forgot-password', { email });
      setState('sent');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
      setState('idle');
    }
  }

  return (
    <AuthCard title="Reset your password">
      {state === 'sent' ? (
        <FormMessage kind="success">
          If an account exists for {email}, we&apos;ve emailed a reset link. It expires in 30 minutes.
        </FormMessage>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <FormMessage kind="error">{error}</FormMessage>}
          <p className="text-sm text-gray-500">Enter your account email and we&apos;ll send you a link to choose a new password.</p>
          <div>
            <label htmlFor="email" className="block text-sm font-medium mb-1">Email</label>
            <input id="email" type="email" required autoComplete="email" value={email}
              onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={inputClass} />
          </div>
          <button type="submit" disabled={state === 'sending'} className={primaryButtonClass}>
            {state === 'sending' ? 'Sending…' : 'Send reset link'}
          </button>
        </form>
      )}
      <p className="text-center text-sm text-gray-500">
        <Link to="/login" className="text-primary font-medium hover:underline">Back to sign in</Link>
      </p>
    </AuthCard>
  );
}
