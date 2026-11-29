import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';
import { homeFor } from '@/lib/redirect';
import { AuthCard, FormMessage } from './AuthCard';
import { useTokenFromUrl } from './useTokenFromUrl';

export default function VerifyEmailPage() {
  const token = useTokenFromUrl();
  const { user, markEmailVerified } = useAuth();
  const [state, setState] = useState<'verifying' | 'done' | 'failed'>(token ? 'verifying' : 'failed');
  const [error, setError] = useState(token ? '' : 'This verification link is incomplete.');
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true; // the token is single use; don't send it twice in StrictMode
    api
      .post('/api/auth/verify-email', { token })
      .then(() => {
        markEmailVerified();
        setState('done');
      })
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
        setState('failed');
      });
  }, [token, markEmailVerified]);

  return (
    <AuthCard title="Email verification">
      {state === 'verifying' && <p className="text-center text-sm text-gray-500" role="status">Confirming your email…</p>}
      {state === 'done' && <FormMessage kind="success">Thanks! Your email address is confirmed.</FormMessage>}
      {state === 'failed' && <FormMessage kind="error">{error} You can request a new link from your dashboard.</FormMessage>}
      <p className="text-center text-sm">
        <Link to={user ? homeFor(user.role) : '/login'} className="text-primary font-medium hover:underline">
          {user ? 'Go to your dashboard' : 'Sign in'}
        </Link>
      </p>
    </AuthCard>
  );
}
