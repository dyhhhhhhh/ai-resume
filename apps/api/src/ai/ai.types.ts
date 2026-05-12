import type { CandidateProfileDto, ScoreResultDto } from '@ai-resume/shared';

export type ExtractedProfile = Omit<CandidateProfileDto, 'id' | 'resumeId' | 'updatedAt'>;

export type ScoreDraft = Omit<ScoreResultDto, 'id' | 'resumeId' | 'jobId' | 'createdAt' | 'job'>;
