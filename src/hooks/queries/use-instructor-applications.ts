import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { ApiResponse, Pagination } from '@/types/course';

export type ApplicationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface InstructorApplication {
  id: number;
  status: ApplicationStatus;
  motivation: string;
  expertise?: string | null;
  reviewNote?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
}

export interface AdminApplication extends InstructorApplication {
  userId: number;
  user: { id: number; firstName: string; lastName: string; email: string; role: string; isEmailVerified: boolean; createdAt: string };
  reviewedBy?: { id: number; firstName: string; lastName: string } | null;
}

export const applicationKeys = {
  mine: () => ['instructor-applications', 'mine'] as const,
  admin: (status: ApplicationStatus, page: number) => ['instructor-applications', 'admin', status, page] as const,
};

export function useMyApplication() {
  return useQuery({
    queryKey: applicationKeys.mine(),
    queryFn: () => api.get<ApiResponse<InstructorApplication | null>>('/api/instructor-applications/me'),
  });
}

export function useApplyToTeach() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { motivation: string; expertise?: string }) =>
      api.post<ApiResponse<InstructorApplication>>('/api/instructor-applications', data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: applicationKeys.mine() }),
  });
}

export function useAdminApplications(status: ApplicationStatus, page: number) {
  return useQuery({
    queryKey: applicationKeys.admin(status, page),
    queryFn: () =>
      api.get<ApiResponse<{ items: AdminApplication[]; pagination: Pagination }>>(
        `/api/admin/instructor-applications?status=${status}&page=${page}&limit=20`
      ),
  });
}

export function useReviewApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, decision, note }: { id: number; decision: 'approve' | 'reject'; note?: string }) =>
      api.post<ApiResponse<InstructorApplication>>(`/api/admin/instructor-applications/${id}/${decision}`, { note }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['instructor-applications', 'admin'] }),
  });
}
