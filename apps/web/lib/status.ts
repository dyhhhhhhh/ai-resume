import type { CandidateStatus } from '@ai-resume/shared';

export const statusLabels: Record<CandidateStatus, string> = {
  pending: '待筛选',
  screen_passed: '初筛通过',
  interviewing: '面试中',
  hired: '已录用',
  rejected: '已淘汰',
};

export const statusClassNames: Record<CandidateStatus, string> = {
  pending: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200',
  screen_passed:
    'border-cyan-200 bg-cyan-50 text-cyan-700 dark:border-cyan-900 dark:bg-cyan-950 dark:text-cyan-200',
  interviewing:
    'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-900 dark:bg-violet-950 dark:text-violet-200',
  hired:
    'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-200',
  rejected: 'border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-200',
};

export function scoreTone(score?: number) {
  if (score == null) return 'text-muted';
  if (score >= 85) return 'text-emerald-600 dark:text-emerald-300';
  if (score >= 70) return 'text-cyan-600 dark:text-cyan-300';
  if (score >= 55) return 'text-amber-600 dark:text-amber-300';
  return 'text-red-600 dark:text-red-300';
}
