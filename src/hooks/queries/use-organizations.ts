import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { OrgRole } from '@/hooks/use-org';
import type { ApiResponse, Pagination } from '@/types/course';

export type OrganizationType = 'SCHOOL' | 'UNIVERSITY' | 'COMPANY' | 'TRAINING_PROVIDER' | 'OTHER';
export type Organization = { id: number; name: string; slug: string; type: OrganizationType };
export type MyMembership = { role: OrgRole; organization: Organization };
export type Member = {
  id: number;
  role: OrgRole;
  createdAt: string;
  user: { id: number; firstName: string; lastName: string; email: string };
};
export type AdminOrganization = Organization & { createdAt: string; _count: { memberships: number; courses: number } };

export const orgKeys = {
  mine: (userId: string | undefined) => ['organizations', 'mine', userId] as const,
  members: (orgId: number | undefined) => ['org', orgId, 'members'] as const,
  admin: (page: number) => ['admin', 'organizations', page] as const,
};

/** Organisations the user belongs to. Fetched without X-Org-Id semantics mattering. */
export function useMyOrganizations(userId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: orgKeys.mine(userId),
    queryFn: () => api.get<ApiResponse<MyMembership[]>>('/api/organizations/mine'),
    enabled,
    staleTime: 60_000,
  });
}

export function useMembers(orgId: number | undefined) {
  return useQuery({
    queryKey: orgKeys.members(orgId),
    queryFn: () => api.get<ApiResponse<Member[]>>('/api/org/members'),
    enabled: !!orgId,
  });
}

function useMemberMutation<TVars>(fn: (vars: TVars) => Promise<unknown>, orgId: number | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: orgKeys.members(orgId) }),
  });
}

export const useAddMember = (orgId: number | undefined) =>
  useMemberMutation((v: { email: string; role: OrgRole }) => api.post('/api/org/members', v), orgId);

export const useChangeMemberRole = (orgId: number | undefined) =>
  useMemberMutation((v: { id: number; role: OrgRole }) =>
    api.patch(`/api/org/members/${v.id}`, { role: v.role }), orgId);

export const useRevokeMember = (orgId: number | undefined) =>
  useMemberMutation((v: { id: number }) => api.delete(`/api/org/members/${v.id}`), orgId);

export function useAdminOrganizations(page: number) {
  return useQuery({
    queryKey: orgKeys.admin(page),
    queryFn: () =>
      api.get<ApiResponse<{ items: AdminOrganization[]; pagination: Pagination }>>(`/api/admin/organizations?page=${page}&limit=20`),
  });
}

export function useCreateOrganization() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (v: { name: string; slug: string; type: OrganizationType; ownerEmail: string }) =>
      api.post<ApiResponse<Organization>>('/api/admin/organizations', v),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'organizations'] }),
  });
}

export type PendingInvitation = {
  id: number;
  email: string;
  role: OrgRole;
  expiresAt: string;
  createdAt: string;
  invitedBy?: { firstName: string; lastName: string } | null;
};
export type InvitationPreview = {
  organization: { name: string; type: OrganizationType };
  role: OrgRole;
  email: string;
  expiresAt: string;
};

export const invitationKeys = {
  pending: (orgId: number | undefined) => ['org', orgId, 'invitations'] as const,
  preview: (token: string | null) => ['invitation', 'preview', token] as const,
};

export function useInvitations(orgId: number | undefined) {
  return useQuery({
    queryKey: invitationKeys.pending(orgId),
    queryFn: () => api.get<ApiResponse<PendingInvitation[]>>('/api/org/invitations'),
    enabled: !!orgId,
  });
}

function useInvitationMutation<TVars>(fn: (vars: TVars) => Promise<unknown>, orgId: number | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: invitationKeys.pending(orgId) }),
  });
}

export const useInvite = (orgId: number | undefined) =>
  useInvitationMutation((v: { email: string; role: OrgRole }) => api.post('/api/org/invitations', v), orgId);

export const useRevokeInvitation = (orgId: number | undefined) =>
  useInvitationMutation((v: { id: number }) => api.delete(`/api/org/invitations/${v.id}`), orgId);

/** Public preview of an invitation (no sign-in needed; the token is the credential). */
export function useInvitationPreview(token: string | null) {
  return useQuery({
    queryKey: invitationKeys.preview(token),
    queryFn: () => api.get<ApiResponse<InvitationPreview>>(`/api/invitations/preview?token=${encodeURIComponent(token!)}`),
    enabled: !!token,
    retry: false,
  });
}
