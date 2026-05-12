export const DEFAULT_DEMO_USERNAME = 'daiyingheng';
export const DEFAULT_DEMO_PASSWORD = 'daiyingheng';

export const candidateStatuses = [
  'pending',
  'screen_passed',
  'interviewing',
  'hired',
  'rejected',
] as const;

export type CandidateStatus = (typeof candidateStatuses)[number];

export const resumeProcessingStatuses = [
  'uploaded',
  'parsing',
  'parsed',
  'extracting',
  'extracted',
  'failed',
] as const;

export type ResumeProcessingStatus = (typeof resumeProcessingStatuses)[number];

export const errorCodes = [
  'VALIDATION_ERROR',
  'UNAUTHORIZED',
  'FORBIDDEN',
  'NOT_FOUND',
  'UPLOAD_FAILED',
  'PDF_PARSE_FAILED',
  'AI_EXTRACT_FAILED',
  'AI_SCORE_FAILED',
  'AI_SERVICE_UNAVAILABLE',
  'CONFIGURATION_ERROR',
  'DATABASE_ERROR',
  'UNKNOWN_ERROR',
] as const;

export type ErrorCode = (typeof errorCodes)[number];

export interface ApiErrorResponse {
  code: ErrorCode;
  message: string;
  details?: unknown;
}

export interface ApiSuccessResponse<T> {
  data: T;
}

export interface EducationItem {
  school: string;
  major: string;
  degree: string;
  graduationTime: string;
}

export interface WorkExperienceItem {
  company: string;
  title: string;
  period: string;
  summary: string;
}

export interface ProjectItem {
  name: string;
  techStack: string[];
  role: string;
  highlights: string;
}

export interface CandidateProfileDto {
  id: string;
  resumeId: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  education: EducationItem[];
  workExperiences: WorkExperienceItem[];
  skills: string[];
  projects: ProjectItem[];
  status: CandidateStatus;
  manualEdited: boolean;
  updatedAt: string;
}

export interface ResumeDto {
  id: string;
  fileName: string;
  storagePath: string;
  thumbnailPath?: string | null;
  rawText?: string | null;
  cleanedText?: string | null;
  parseStatus: ResumeProcessingStatus;
  extractStatus: ResumeProcessingStatus;
  uploadedAt: string;
  updatedAt: string;
  candidateProfile?: CandidateProfileDto | null;
  scores?: ScoreResultDto[];
}

export interface JobDescriptionDto {
  id: string;
  title: string;
  description: string;
  requiredSkills: string[];
  bonusSkills: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ScoreResultDto {
  id: string;
  resumeId: string;
  jobId: string;
  overallScore: number;
  skillScore: number;
  experienceScore: number;
  educationScore: number;
  aiComment: string;
  strengths: string[];
  weaknesses: string[];
  createdAt: string;
  job?: JobDescriptionDto;
}

export type ExtractStreamEventName = 'started' | 'chunk' | 'profile' | 'completed' | 'error';

export type ScoreStreamEventName =
  | 'started'
  | 'analyzing_skills'
  | 'analyzing_experience'
  | 'analyzing_education'
  | 'score'
  | 'completed'
  | 'error';

export interface StreamEvent<TName extends string = string, TPayload = unknown> {
  event: TName;
  data: TPayload;
}

export interface PaginatedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}
