import pdfParse from 'pdf-parse';
import { Inject, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { CandidateProfileDto, StreamEvent } from '@ai-resume/shared';
import { AiService } from '../ai/ai.service';
import type { ExtractedProfile } from '../ai/ai.types';
import { ApiError } from '../common/api-error';
import { assertPdfFile } from '../common/validation';
import type { AuthenticatedUser } from '../common/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { normalizeResumeFileName } from './file-name';
import { toCandidateProfileDto, toResumeDto } from './resume.mapper';
import type { ResumeListQueryDto, UpdateCandidateProfileDto } from './dto';

function cleanResumeText(rawText: string) {
  return rawText.replace(/\u0000/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}

function safeFileName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 120);
}

function inputJson(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

@Injectable()
export class ResumesService {
  @Inject(PrismaService)
  private readonly prisma!: PrismaService;

  @Inject(StorageService)
  private readonly storage!: StorageService;

  @Inject(AiService)
  private readonly ai!: AiService;

  async upload(user: AuthenticatedUser, files: Express.Multer.File[]) {
    if (!files.length) {
      throw new ApiError('VALIDATION_ERROR', '请至少选择一份 PDF 简历');
    }

    return Promise.all(
      files.map(async (file) => {
        const fileName = normalizeResumeFileName(file.originalname);
        assertPdfFile({ originalname: fileName, mimetype: file.mimetype });
        const storagePath = `${user.id}/${Date.now()}-${safeFileName(fileName)}`;
        await this.storage.uploadResume(storagePath, file.buffer, file.mimetype);

        let rawText = '';
        let cleanedText = '';
        let parseStatus: 'parsed' | 'failed' = 'parsed';

        try {
          const parsed = await pdfParse(file.buffer);
          rawText = parsed.text ?? '';
          cleanedText = cleanResumeText(rawText);
        } catch {
          parseStatus = 'failed';
        }

        const resume = await this.prisma.resume.create({
          data: {
            userId: user.id,
            fileName,
            storagePath,
            rawText,
            cleanedText,
            parseStatus,
            extractStatus: parseStatus === 'parsed' ? 'uploaded' : 'failed',
          },
          include: { candidateProfile: true, scores: { include: { job: true } } },
        });

        return toResumeDto(resume);
      }),
    );
  }

  async list(user: AuthenticatedUser, query: ResumeListQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const keyword = query.keyword?.trim().toLowerCase();
    const skill = query.skill?.trim().toLowerCase();

    const resumes = await this.prisma.resume.findMany({
      where: { userId: user.id },
      include: { candidateProfile: true, scores: { include: { job: true } } },
      orderBy: { uploadedAt: 'desc' },
    });

    let items = resumes.map(toResumeDto);

    if (keyword) {
      items = items.filter((resume) => {
        const profile = resume.candidateProfile;
        const haystack = [
          resume.fileName,
          profile?.name,
          profile?.city,
          ...(profile?.skills ?? []),
          ...(profile?.education.map((item) => item.school) ?? []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(keyword);
      });
    }

    if (skill) {
      items = items.filter((resume) =>
        resume.candidateProfile?.skills.some((item) => item.toLowerCase().includes(skill)),
      );
    }

    if (query.status) {
      items = items.filter((resume) => resume.candidateProfile?.status === query.status);
    }

    const direction = query.sortOrder === 'asc' ? 1 : -1;
    items.sort((a, b) => {
      if (query.sortBy === 'score') {
        const aScore = a.scores?.[0]?.overallScore ?? -1;
        const bScore = b.scores?.[0]?.overallScore ?? -1;
        return (aScore - bScore) * direction;
      }
      return (new Date(a.uploadedAt).getTime() - new Date(b.uploadedAt).getTime()) * direction;
    });

    const total = items.length;
    const start = (page - 1) * pageSize;
    return { items: items.slice(start, start + pageSize), page, pageSize, total };
  }

  async detail(user: AuthenticatedUser, resumeId: string) {
    const resume = await this.prisma.resume.findFirst({
      where: { id: resumeId, userId: user.id },
      include: { candidateProfile: true, scores: { include: { job: true } } },
    });
    if (!resume) {
      throw new ApiError('NOT_FOUND', '简历不存在', 404);
    }
    return toResumeDto(resume);
  }

  async updateProfile(user: AuthenticatedUser, resumeId: string, dto: UpdateCandidateProfileDto) {
    await this.detail(user, resumeId);
    const profile = await this.prisma.candidateProfile.upsert({
      where: { resumeId },
      update: {
        name: dto.name,
        phone: dto.phone,
        email: dto.email,
        city: dto.city,
        education: dto.education ? inputJson(dto.education) : undefined,
        workExperiences: dto.workExperiences ? inputJson(dto.workExperiences) : undefined,
        skills: dto.skills ? inputJson(dto.skills) : undefined,
        projects: dto.projects ? inputJson(dto.projects) : undefined,
        status: dto.status as any,
        manualEdited: true,
      },
      create: {
        resumeId,
        name: dto.name ?? '',
        phone: dto.phone ?? '',
        email: dto.email ?? '',
        city: dto.city ?? '',
        education: inputJson(dto.education ?? []),
        workExperiences: inputJson(dto.workExperiences ?? []),
        skills: inputJson(dto.skills ?? []),
        projects: inputJson(dto.projects ?? []),
        status: (dto.status as any) ?? 'pending',
        manualEdited: true,
      },
    });
    return toCandidateProfileDto(profile);
  }

  async getSignedFileUrl(user: AuthenticatedUser, resumeId: string) {
    const resume = await this.detail(user, resumeId);
    return this.storage.createSignedUrl(resume.storagePath);
  }

  async *extractStream(
    user: AuthenticatedUser,
    resumeId: string,
  ): AsyncGenerator<StreamEvent<string, unknown>> {
    const resume = await this.detail(user, resumeId);
    if (!resume.cleanedText && !resume.rawText) {
      yield { event: 'error', data: { code: 'PDF_PARSE_FAILED', message: '简历文本为空，无法提取' } };
      return;
    }

    yield { event: 'started', data: { resumeId, message: '开始 AI 信息提取' } };
    await this.prisma.resume.update({ where: { id: resumeId }, data: { extractStatus: 'extracting' } });

    try {
      yield { event: 'chunk', data: { stage: 'reading_resume', message: '正在读取简历文本' } };
      const profile = await this.ai.extractProfile(resume.cleanedText || resume.rawText || '');
      yield { event: 'chunk', data: { stage: 'saving_profile', message: '正在保存结构化候选人信息' } };
      const saved = await this.saveExtractedProfile(resumeId, profile);
      await this.prisma.resume.update({ where: { id: resumeId }, data: { extractStatus: 'extracted' } });
      yield { event: 'profile', data: saved };
      yield { event: 'completed', data: { resumeId, message: 'AI 信息提取完成' } };
    } catch (error) {
      await this.prisma.resume.update({ where: { id: resumeId }, data: { extractStatus: 'failed' } });
      const message = error instanceof ApiError ? error.message : 'AI 信息提取失败';
      const code = error instanceof ApiError ? error.code : 'AI_EXTRACT_FAILED';
      yield { event: 'error', data: { code, message } };
    }
  }

  private async saveExtractedProfile(resumeId: string, profile: ExtractedProfile): Promise<CandidateProfileDto> {
    const saved = await this.prisma.candidateProfile.upsert({
      where: { resumeId },
      update: {
        name: profile.name ?? '',
        phone: profile.phone ?? '',
        email: profile.email ?? '',
        city: profile.city ?? '',
        education: inputJson(profile.education ?? []),
        workExperiences: inputJson(profile.workExperiences ?? []),
        skills: inputJson(profile.skills ?? []),
        projects: inputJson(profile.projects ?? []),
        status: profile.status ?? 'pending',
        manualEdited: false,
      },
      create: {
        resumeId,
        name: profile.name ?? '',
        phone: profile.phone ?? '',
        email: profile.email ?? '',
        city: profile.city ?? '',
        education: inputJson(profile.education ?? []),
        workExperiences: inputJson(profile.workExperiences ?? []),
        skills: inputJson(profile.skills ?? []),
        projects: inputJson(profile.projects ?? []),
        status: profile.status ?? 'pending',
        manualEdited: false,
      },
    });
    return toCandidateProfileDto(saved);
  }
}
