import type { JobDescriptionDto } from '@ai-resume/shared';
import type { JobDescription } from '@prisma/client';
import { jsonArray } from '../common/json';

export function toJobDto(job: JobDescription): JobDescriptionDto {
  return {
    id: job.id,
    title: job.title,
    description: job.description,
    requiredSkills: jsonArray<string>(job.requiredSkills),
    bonusSkills: jsonArray<string>(job.bonusSkills),
    createdAt: job.createdAt.toISOString(),
    updatedAt: job.updatedAt.toISOString(),
  };
}
