import useSWR from 'swr';
import type { JobDescriptionDto, PaginatedResult, ResumeDto } from '@ai-resume/shared';
import { apiFetch } from './client';

export interface UserDto {
  id: string;
  username: string;
}

export function useMe() {
  return useSWR<UserDto>('/api/auth/me', () => apiFetch<UserDto>('/api/auth/me'), {
    shouldRetryOnError: false,
  });
}

export function useJobs() {
  return useSWR<JobDescriptionDto[]>('/api/jobs', () => apiFetch<JobDescriptionDto[]>('/api/jobs'));
}

export function useResumeList(query: string) {
  return useSWR<PaginatedResult<ResumeDto>>(`/api/resumes?${query}`, () =>
    apiFetch<PaginatedResult<ResumeDto>>(`/api/resumes?${query}`),
  );
}

export function useResume(id: string) {
  return useSWR<ResumeDto>(id ? `/api/resumes/${id}` : null, () => apiFetch<ResumeDto>(`/api/resumes/${id}`));
}
