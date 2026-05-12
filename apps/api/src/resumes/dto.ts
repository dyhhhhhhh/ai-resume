import { Transform, Type } from 'class-transformer';
import { IsArray, IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { candidateStatuses } from '@ai-resume/shared';

export class ResumeListQueryDto {
  @IsOptional()
  @IsString()
  keyword?: string;

  @IsOptional()
  @IsString()
  skill?: string;

  @IsOptional()
  @IsIn(candidateStatuses)
  status?: string;

  @IsOptional()
  @IsString()
  sortBy?: string;

  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;
}

export class UpdateCandidateProfileDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @Transform(({ value }) => (Array.isArray(value) ? value : []))
  @IsArray()
  education?: unknown[];

  @IsOptional()
  @Transform(({ value }) => (Array.isArray(value) ? value : []))
  @IsArray()
  workExperiences?: unknown[];

  @IsOptional()
  @Transform(({ value }) => (Array.isArray(value) ? value : []))
  @IsArray()
  skills?: string[];

  @IsOptional()
  @Transform(({ value }) => (Array.isArray(value) ? value : []))
  @IsArray()
  projects?: unknown[];

  @IsOptional()
  @IsIn(candidateStatuses)
  status?: string;
}
