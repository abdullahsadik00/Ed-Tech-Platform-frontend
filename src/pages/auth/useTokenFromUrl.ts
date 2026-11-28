import { useState } from 'react';

// Tokens already taken from the URL, by page. If the page component mounts again
// after the address bar was cleaned, it still gets its token.
const captured = new Map<string, string>();

/**
 * Reads `?token=` from the current URL, then removes it from the address bar, so
 * single-use tokens don't linger in history or leak through the Referer header.
 */
export function useTokenFromUrl(): string | null {
  const [token] = useState(() => {
    const page = window.location.pathname;
    const fromUrl = new URLSearchParams(window.location.search).get('token');
    if (fromUrl) {
      captured.set(page, fromUrl);
      window.history.replaceState(window.history.state, '', page);
      return fromUrl;
    }
    return captured.get(page) ?? null;
  });
  return token;
}
