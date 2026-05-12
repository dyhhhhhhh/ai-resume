import { Inject, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ApiError } from '../common/api-error';
import type { AuthenticatedUser } from '../common/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import type { JobDescriptionDto, UpdateJobDescriptionDto } from './dto';
import { toJobDto } from './job.mapper';

function json(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

@Injectable()
export class JobsService {
  @Inject(PrismaService)
  private readonly prisma!: PrismaService;

  async create(user: AuthenticatedUser, dto: JobDescriptionDto) {
    const job = await this.prisma.jobDescription.create({
      data: {
        userId: user.id,
        title: dto.title,
        description: dto.description,
        requiredSkills: json(dto.requiredSkills ?? []),
        bonusSkills: json(dto.bonusSkills ?? []),
      },
    });
    return toJobDto(job);
  }

  async list(user: AuthenticatedUser) {
    const jobs = await this.prisma.jobDescription.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: 'desc' },
    });
    return jobs.map(toJobDto);
  }

  async detail(user: AuthenticatedUser, id: string) {
    const job = await this.prisma.jobDescription.findFirst({ where: { id, userId: user.id } });
    if (!job) {
      throw new ApiError('NOT_FOUND', 'JD 不存在', 404);
    }
    return toJobDto(job);
  }

  async update(user: AuthenticatedUser, id: string, dto: UpdateJobDescriptionDto) {
    await this.detail(user, id);
    const job = await this.prisma.jobDescription.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description,
        requiredSkills: dto.requiredSkills ? json(dto.requiredSkills) : undefined,
        bonusSkills: dto.bonusSkills ? json(dto.bonusSkills) : undefined,
      },
    });
    return toJobDto(job);
  }

  async remove(user: AuthenticatedUser, id: string) {
    await this.detail(user, id);
    await this.prisma.jobDescription.delete({ where: { id } });
    return { ok: true };
  }
}
