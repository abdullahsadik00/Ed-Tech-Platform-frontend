/**
 * Reads the `exp` claim of a JWT without verifying it. That's fine for UX: the
 * server still verifies every request. This only lets the app notice an expired
 * session before the first API call fails (BUG-04).
 */
export function tokenExpiresAt(token: string): number | null {
  const payload = token.split('.')[1];
  if (!payload) return null;
  try {
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const json = JSON.parse(atob(base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')));
    return typeof json.exp === 'number' ? json.exp * 1000 : null;
  } catch {
    return null;
  }
}

/** True when the token is missing, unreadable, or past its expiry (with a small clock-skew allowance). */
export function isTokenExpired(token: string | null | undefined, now: number = Date.now(), skewMs = 30_000): boolean {
  if (!token) return true;
  const expiresAt = tokenExpiresAt(token);
  return expiresAt === null || expiresAt - skewMs <= now;
}
