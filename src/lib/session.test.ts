import { describe, expect, it } from 'vitest';
import { isTokenExpired, tokenExpiresAt } from './session';

const b64url = (obj: object) =>
  btoa(JSON.stringify(obj)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const jwt = (payload: object) => `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url(payload)}.sig`;

describe('isTokenExpired', () => {
  const now = Date.UTC(2026, 10, 28, 12, 0, 0);

  it('is false for a token that expires in the future', () => {
    expect(isTokenExpired(jwt({ userId: 1, exp: now / 1000 + 3600 }), now)).toBe(false);
  });

  it('is true once the expiry has passed', () => {
    expect(isTokenExpired(jwt({ userId: 1, exp: now / 1000 - 1 }), now)).toBe(true);
  });

  it('treats a token expiring within the skew window as expired', () => {
    expect(isTokenExpired(jwt({ exp: now / 1000 + 10 }), now)).toBe(true);
  });

  it.each([null, undefined, '', 'garbage', 'a.b.c', jwt({ userId: 1 })])('is true for missing or unreadable token %j', (token) => {
    expect(isTokenExpired(token as string | null, now)).toBe(true);
  });

  it('decodes base64url payloads that need padding', () => {
    expect(tokenExpiresAt(jwt({ exp: 1_800_000_000, n: 'é?~' }))).toBe(1_800_000_000_000);
  });
});
