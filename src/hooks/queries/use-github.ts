import { useQuery } from '@tanstack/react-query';
import { fetchContributors, fetchRecentCommits, fetchRepoStats } from '@/lib/github';

// Public GitHub data. No retries: on rate limiting or network errors the UI shows a
// fallback instead of hammering the API.
const options = { staleTime: 10 * 60 * 1000, retry: false, refetchOnWindowFocus: false } as const;

export const useRepoStats = () => useQuery({ queryKey: ['github', 'repos'], queryFn: fetchRepoStats, ...options });
export const useContributors = () => useQuery({ queryKey: ['github', 'contributors'], queryFn: fetchContributors, ...options });
export const useRecentCommits = () => useQuery({ queryKey: ['github', 'commits'], queryFn: () => fetchRecentCommits(5), ...options });
