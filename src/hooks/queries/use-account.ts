import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';

/** The signed-in person's account as the API returns it (/api/auth/me). */
export type AccountUser = {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  isEmailVerified: boolean;
  bio: string | null;
  avatar: string | null;
};

export type ProfileInput = Partial<Pick<AccountUser, 'firstName' | 'lastName' | 'bio' | 'avatar'>>;

const meKey = ['account', 'me'] as const;

export function useAccount() {
  return useQuery({
    queryKey: meKey,
    queryFn: async () => (await api.get<{ data: { user: AccountUser } }>('/api/auth/me')).data.user,
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: ProfileInput) =>
      (await api.patch<{ data: { user: AccountUser } }>('/api/account/profile', data)).data.user,
    onSuccess: (user) => {
      queryClient.setQueryData(meKey, user);
      // Refresh the name shown in the header and menus.
      void useAuth.getState().hydrate();
    },
  });
}

/**
 * Downloads the person's data export as a file. The response is a JSON attachment;
 * it's fetched with the session cookie and saved through a temporary object URL.
 */
export async function downloadAccountExport() {
  const get = () => fetch('/api/account/export', { credentials: 'include' });
  let res = await get();
  if (res.status === 401) {
    // The 15-minute access cookie expired: renew it once, as the API client does.
    await fetch('/api/auth/refresh', { method: 'POST', credentials: 'include' });
    res = await get();
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.message ?? `Download failed (${res.status})`);
  }
  const name = /filename="([^"]+)"/.exec(res.headers.get('Content-Disposition') ?? '')?.[1] ?? 'edtech-account.json';
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Deletes the account. The caller leaves the signed-in area, then calls useAuth.clear(). */
export function useDeleteAccount() {
  return useMutation({
    mutationFn: (input: { password: string; confirm: string }) => api.post('/api/account/delete', input),
  });
}
