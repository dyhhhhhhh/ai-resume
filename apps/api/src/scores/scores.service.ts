import { Inject, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { ScoreResultDto, StreamEvent } from '@ai-resume/shared';
import { AiService } from '../ai/ai.service';
import type { ScoreDraft } from '../ai/ai.types';
import { ApiError } from '../common/api-error';
import { clampScore } from '../common/json';
import type { AuthenticatedUser } from '../common/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { toJobDto } from '../jobs/job.mapper';
import { toScoreDto } from '../resumes/resume.mapper';
import type { CreateScoreDto } from './dto';

function json(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

@Injectable()
export class ScoresService {
  @Inject(PrismaService)
  private readonly prisma!: PrismaService;

  @Inject(AiService)
  private readonly ai!: AiService;

  async prepare(user: AuthenticatedUser, dto: CreateScoreDto) {
    await this.getResumeAndJob(user, dto.resumeId, dto.jobId);
    const existing = await this.findScore(user, dto.resumeId, dto.jobId);
    return { resumeId: dto.resumeId, jobId: dto.jobId, existing };
  }

  async findScore(user: AuthenticatedUser, resumeId: string, jobId?: string) {
    const score = await this.prisma.scoreResult.findFirst({
      where: {
        resumeId,
        ...(jobId ? { jobId } : {}),
        resume: { userId: user.id },
        job: { userId: user.id },
      },
      include: { job: true },
      orderBy: { createdAt: 'desc' },
    });
    return score ? toScoreDto(score) : null;
  }

  async *scoreStream(
    user: AuthenticatedUser,
    resumeId: string,
    jobId: string,
  ): AsyncGenerator<StreamEvent<string, unknown>> {
    yield { event: 'started', data: { resumeId, jobId, message: '开始岗位匹配评分' } };

    try {
      yield { event: 'analyzing_skills', data: { message: '正在分析技能匹配度' } };
      yield { event: 'analyzing_experience', data: { message: '正在分析经验相关性' } };
      yield { event: 'analyzing_education', data: { message: '正在分析教育背景契合度' } };
      const score = await this.calculateAndSave(user, resumeId, jobId);
      yield { event: 'score', data: score };
      yield { event: 'completed', data: { resumeId, jobId, message: 'AI 评分完成' } };
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'AI 评分失败';
      const code = error instanceof ApiError ? error.code : 'AI_SCORE_FAILED';
      yield { event: 'error', data: { code, message } };
    }
  }

  async calculateAndSave(user: AuthenticatedUser, resumeId: string, jobId: string): Promise<ScoreResultDto> {
    const { resume, job } = await this.getResumeAndJob(user, resumeId, jobId);
    if (!resume.candidateProfile) {
      throw new ApiError('VALIDATION_ERROR', '请先完成候选人 AI 信息提取');
    }

    const draft = await this.ai.scoreCandidate(resume.candidateProfile, toJobDto(job));
    return this.saveScore(resumeId, jobId, draft);
  }

  private async saveScore(resumeId: string, jobId: string, draft: ScoreDraft) {
    const score = await this.prisma.scoreResult.upsert({
      where: { resumeId_jobId: { resumeId, jobId } },
      update: {
        overallScore: clampScore(draft.overallScore),
        skillScore: clampScore(draft.skillScore),
        experienceScore: clampScore(draft.experienceScore),
        educationScore: clampScore(draft.educationScore),
        aiComment: draft.aiComment ?? '',
        strengths: json(draft.strengths ?? []),
        weaknesses: json(draft.weaknesses ?? []),
      },
      create: {
        resumeId,
        jobId,
        overallScore: clampScore(draft.overallScore),
        skillScore: clampScore(draft.skillScore),
        experienceScore: clampScore(draft.experienceScore),
        educationScore: clampScore(draft.educationScore),
        aiComment: draft.aiComment ?? '',
        strengths: json(draft.strengths ?? []),
        weaknesses: json(draft.weaknesses ?? []),
      },
      include: { job: true },
    });
    return toScoreDto(score);
  }

  private async getResumeAndJob(user: AuthenticatedUser, resumeId: string, jobId: string) {
    const [resume, job] = await Promise.all([
      this.prisma.resume.findFirst({
        where: { id: resumeId, userId: user.id },
        include: { candidateProfile: true },
      }),
      this.prisma.jobDescription.findFirst({ where: { id: jobId, userId: user.id } }),
    ]);

    if (!resume) {
      throw new ApiError('NOT_FOUND', '简历不存在', 404);
    }
    if (!job) {
      throw new ApiError('NOT_FOUND', 'JD 不存在', 404);
    }

    return { resume, job };
  }
}
