import { Inject, Injectable } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import type { AuthenticatedUser } from '../common/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { toResumeDto } from '../resumes/resume.mapper';
import { ScoresService } from '../scores/scores.service';
import type { CompareCandidatesDto, CompareJobsDto } from './dto';

@Injectable()
export class CompareService {
  @Inject(PrismaService)
  private readonly prisma!: PrismaService;

  @Inject(ScoresService)
  private readonly scores!: ScoresService;

  async compareCandidates(user: AuthenticatedUser, dto: CompareCandidatesDto) {
    const resumes = await this.prisma.resume.findMany({
      where: { userId: user.id, id: { in: dto.resumeIds } },
      include: { candidateProfile: true, scores: { include: { job: true } } },
    });

    if (resumes.length !== dto.resumeIds.length) {
      throw new ApiError('NOT_FOUND', '部分候选人不存在或无权访问', 404);
    }

    const ordered = dto.resumeIds
      .map((id) => resumes.find((resume) => resume.id === id))
      .filter(Boolean)
      .map((resume) => toResumeDto(resume!));

    return { candidates: ordered };
  }

  async compareJobs(user: AuthenticatedUser, dto: CompareJobsDto) {
    const results = [];

    for (const jobId of dto.jobIds) {
      const existing = await this.scores.findScore(user, dto.resumeId, jobId);
      results.push(existing ?? (await this.scores.calculateAndSave(user, dto.resumeId, jobId)));
    }

    return { resumeId: dto.resumeId, scores: results };
  }
}
