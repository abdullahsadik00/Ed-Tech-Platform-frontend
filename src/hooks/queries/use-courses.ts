import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type {
  Course,
  Section,
  SubSection,
  ApiResponse,
  PaginatedCoursesResponse,
} from '@/types/course';

export const courseKeys = {
  all: ['courses'] as const,
  list: (filters: Record<string, unknown>) => ['courses', 'list', filters] as const,
  detail: (id: number) => ['courses', 'detail', id] as const,
  mine: () => ['courses', 'mine'] as const,
};

interface CourseFilters {
  search?: string;
  level?: string;
  page?: number;
  limit?: number;
  featured?: boolean;
}

function buildQueryString(filters: CourseFilters) {
  const params = new URLSearchParams();
  if (filters.search) params.set('search', filters.search);
  if (filters.level) params.set('level', filters.level);
  if (filters.page) params.set('page', String(filters.page));
  if (filters.limit) params.set('limit', String(filters.limit));
  if (filters.featured) params.set('featured', 'true');
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export function useCourses(filters: CourseFilters = {}) {
  return useQuery({
    queryKey: courseKeys.list(filters as Record<string, unknown>),
    queryFn: () =>
      api.get<ApiResponse<PaginatedCoursesResponse>>(
        `/api/courses${buildQueryString(filters)}`
      ),
  });
}

export function useCourse(id: number) {
  return useQuery({
    queryKey: courseKeys.detail(id),
    queryFn: () => api.get<ApiResponse<Course>>(`/api/courses/${id}`),
    enabled: id > 0,
  });
}

export function useInstructorCourses() {
  return useQuery({
    queryKey: courseKeys.mine(),
    queryFn: () => api.get<ApiResponse<Course[]>>('/api/courses/mine'),
  });
}

export function useCreateCourse() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      api.post<ApiResponse<Course>>('/api/courses', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: courseKeys.mine() });
    },
  });
}

export function useUpdateCourse(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      api.put<ApiResponse<Course>>(`/api/courses/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: courseKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: courseKeys.mine() });
    },
  });
}

export function usePublishCourse() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      api.put<ApiResponse<Course>>(`/api/courses/${id}/publish`, {}),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: courseKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: courseKeys.mine() });
    },
  });
}

export function useCreateSection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      courseId,
      data,
    }: {
      courseId: number;
      data: Record<string, unknown>;
    }) =>
      api.post<ApiResponse<Section>>(`/api/courses/${courseId}/sections`, data),
    onSuccess: (_data, { courseId }) => {
      queryClient.invalidateQueries({ queryKey: courseKeys.detail(courseId) });
    },
  });
}

export function useDeleteSection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      sectionId,
    }: {
      sectionId: number;
      courseId: number;
    }) => api.delete<ApiResponse<{ id: number }>>(`/api/sections/${sectionId}`),
    onSuccess: (_data, { courseId }) => {
      queryClient.invalidateQueries({ queryKey: courseKeys.detail(courseId) });
    },
  });
}

export function useCreateSubSection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      sectionId,
      data,
    }: {
      sectionId: number;
      courseId: number;
      data: Record<string, unknown>;
    }) =>
      api.post<ApiResponse<SubSection>>(
        `/api/sections/${sectionId}/subsections`,
        data
      ),
    onSuccess: (_data, { courseId }) => {
      queryClient.invalidateQueries({ queryKey: courseKeys.detail(courseId) });
    },
  });
}

export function useDeleteSubSection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      subSectionId,
    }: {
      subSectionId: number;
      courseId: number;
    }) =>
      api.delete<ApiResponse<{ id: number }>>(`/api/subsections/${subSectionId}`),
    onSuccess: (_data, { courseId }) => {
      queryClient.invalidateQueries({ queryKey: courseKeys.detail(courseId) });
    },
  });
}

export function useUpdateSection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      sectionId,
      data,
    }: {
      sectionId: number;
      courseId: number;
      data: Record<string, unknown>;
    }) => api.put<ApiResponse<Section>>(`/api/sections/${sectionId}`, data),
    onSuccess: (_data, { courseId }) => {
      queryClient.invalidateQueries({ queryKey: courseKeys.detail(courseId) });
    },
  });
}

export function useUpdateSubSection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      subSectionId,
      data,
    }: {
      subSectionId: number;
      courseId: number;
      data: Record<string, unknown>;
    }) => api.put<ApiResponse<SubSection>>(`/api/subsections/${subSectionId}`, data),
    onSuccess: (_data, { courseId }) => {
      queryClient.invalidateQueries({ queryKey: courseKeys.detail(courseId) });
    },
  });
}

type OrderRow = { id: number; order: number };

/** Sends every section id of the course in the new order (applied in one transaction). */
export function useReorderSections() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ courseId, ids }: { courseId: number; ids: number[] }) =>
      api.put<ApiResponse<OrderRow[]>>(`/api/courses/${courseId}/sections/order`, { ids }),
    onSettled: (_data, _err, { courseId }) => {
      queryClient.invalidateQueries({ queryKey: courseKeys.detail(courseId) });
    },
  });
}

/** Sends every lesson id of the section in the new order (applied in one transaction). */
export function useReorderLessons() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ sectionId, ids }: { sectionId: number; courseId: number; ids: number[] }) =>
      api.put<ApiResponse<OrderRow[]>>(`/api/sections/${sectionId}/subsections/order`, { ids }),
    onSettled: (_data, _err, { courseId }) => {
      queryClient.invalidateQueries({ queryKey: courseKeys.detail(courseId) });
    },
  });
}

export type CourseLearner = {
  userId: number;
  name: string;
  email?: string;
  status: string;
  enrolledAt: string;
  lastActivity: string | null;
  completedLessons: number;
  totalLessons: number;
  progress: number;
  completedLessonIds: number[];
};

export type CourseLearners = {
  course: { id: number; title: string };
  lessons: { id: number; title: string; section: string }[];
  learners: CourseLearner[];
  pagination: { total: number; page: number; limit: number; pages: number };
};

/** Learners of a course and which lessons they finished (course managers only). */
export function useCourseLearners(courseId: number, page = 1) {
  return useQuery({
    queryKey: ['courses', 'learners', courseId, page] as const,
    queryFn: () => api.get<ApiResponse<CourseLearners>>(`/api/courses/${courseId}/learners?page=${page}&limit=50`),
    enabled: courseId > 0,
  });
}
