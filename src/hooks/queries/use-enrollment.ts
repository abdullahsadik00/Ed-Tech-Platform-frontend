import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { ApiResponse, Enrollment } from '@/types/course';
import { courseKeys } from './use-courses';

export const enrollmentKeys = {
  mine: () => ['enrollments', 'mine'] as const,
  check: (courseId: number) => ['enrollments', 'check', courseId] as const,
};

export function useMyEnrollments() {
  return useQuery({
    queryKey: enrollmentKeys.mine(),
    queryFn: () => api.get<ApiResponse<Enrollment[]>>('/api/enrollments/me'),
  });
}

export function useCheckEnrollment(courseId: number) {
  return useQuery({
    queryKey: enrollmentKeys.check(courseId),
    queryFn: () =>
      api.get<ApiResponse<{ enrolled: boolean; enrollment: Enrollment | null }>>(
        `/api/courses/${courseId}/enrollment`
      ),
    enabled: courseId > 0,
    retry: false,
  });
}

export function useEnroll() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (courseId: number) =>
      api.post<ApiResponse<Enrollment>>(`/api/courses/${courseId}/enroll`, {}),
    // Awaited before the caller's onSuccess runs, so navigating to the player
    // straight after enrolling sees fresh data:
    // - the enrollment check is set to enrolled immediately; previously the player
    //   read the cached "not enrolled" answer and bounced back to the course page
    // - the course detail is refetched, because lesson content is only returned
    //   to enrolled users (SEC-02)
    onSuccess: async (response, courseId) => {
      queryClient.setQueryData(enrollmentKeys.check(courseId), {
        success: true,
        data: { enrolled: true, enrollment: response.data },
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: enrollmentKeys.mine() }),
        queryClient.invalidateQueries({ queryKey: courseKeys.detail(courseId) }),
      ]);
    },
  });
}
