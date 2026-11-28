import { useState } from 'react';

/**
 * Reads `?token=` from the current URL once, then removes it from the address bar,
 * so single-use tokens don't linger in history or leak through the Referer header.
 */
export function useTokenFromUrl(): string | null {
  const [token] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const value = params.get('token');
    if (value) window.history.replaceState(window.history.state, '', window.location.pathname);
    return value;
  });
  return token;
}
