import type {
  CandidateProfileDto,
  EducationItem,
  ProjectItem,
  ResumeDto,
  ScoreResultDto,
  WorkExperienceItem,
} from '@ai-resume/shared';
import type { CandidateProfile, JobDescription, Resume, ScoreResult } from '@prisma/client';
import { jsonArray } from '../common/json';
import { toJobDto } from '../jobs/job.mapper';
import { normalizeResumeFileName } from './file-name';

type ResumeWithRelations = Resume & {
  candidateProfile?: CandidateProfile | null;
  scores?: Array<ScoreResult & { job?: JobDescription | null }>;
};

export function toCandidateProfileDto(profile: CandidateProfile): CandidateProfileDto {
  return {
    id: profile.id,
    resumeId: profile.resumeId,
    name: profile.name,
    phone: profile.phone,
    email: profile.email,
    city: profile.city,
    education: jsonArray<EducationItem>(profile.education),
    workExperiences: jsonArray<WorkExperienceItem>(profile.workExperiences),
    skills: jsonArray<string>(profile.skills),
    projects: jsonArray<ProjectItem>(profile.projects),
    status: profile.status,
    manualEdited: profile.manualEdited,
    updatedAt: profile.updatedAt.toISOString(),
  };
}

export function toScoreDto(score: ScoreResult & { job?: JobDescription | null }): ScoreResultDto {
  return {
    id: score.id,
    resumeId: score.resumeId,
    jobId: score.jobId,
    overallScore: score.overallScore,
    skillScore: score.skillScore,
    experienceScore: score.experienceScore,
    educationScore: score.educationScore,
    aiComment: score.aiComment,
    strengths: jsonArray<string>(score.strengths),
    weaknesses: jsonArray<string>(score.weaknesses),
    createdAt: score.createdAt.toISOString(),
    job: score.job ? toJobDto(score.job) : undefined,
  };
}

export function toResumeDto(resume: ResumeWithRelations): ResumeDto {
  return {
    id: resume.id,
    fileName: normalizeResumeFileName(resume.fileName),
    storagePath: resume.storagePath,
    thumbnailPath: resume.thumbnailPath,
    rawText: resume.rawText,
    cleanedText: resume.cleanedText,
    parseStatus: resume.parseStatus,
    extractStatus: resume.extractStatus,
    uploadedAt: resume.uploadedAt.toISOString(),
    updatedAt: resume.updatedAt.toISOString(),
    candidateProfile: resume.candidateProfile
      ? toCandidateProfileDto(resume.candidateProfile)
      : null,
    scores: resume.scores?.map(toScoreDto) ?? [],
  };
}
