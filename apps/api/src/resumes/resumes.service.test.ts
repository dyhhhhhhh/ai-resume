import { describe, expect, it, vi } from 'vitest';
import { ResumesService } from './resumes.service';

vi.mock('pdf-parse', () => ({
  default: vi.fn(async () => ({ text: '姓名：测试候选人\n技能：React TypeScript' })),
}));

describe('ResumesService.upload', () => {
  it('restores UTF-8 Chinese file names received from multipart uploads', async () => {
    const service = new ResumesService();
    const uploadResume = vi.fn(async (path: string) => path);
    const createResume = vi.fn(async ({ data }) => ({
      id: 'resume-1',
      ...data,
      thumbnailPath: null,
      uploadedAt: new Date('2026-05-12T00:00:00.000Z'),
      updatedAt: new Date('2026-05-12T00:00:00.000Z'),
      candidateProfile: null,
      scores: [],
    }));

    Object.assign(service as unknown as { storage: unknown; prisma: unknown }, {
      storage: { uploadResume },
      prisma: { resume: { create: createResume } },
    });

    const fileName = '戴颖恒-前端-简历.pdf';
    const mojibakeFileName = Buffer.from(fileName, 'utf8').toString('latin1');
    const [resume] = await service.upload(
      { id: 'user-1', username: 'daiyingheng' },
      [
        {
          originalname: mojibakeFileName,
          mimetype: 'application/pdf',
          buffer: Buffer.from('%PDF-1.4'),
        } as Express.Multer.File,
      ],
    );

    expect(resume.fileName).toBe(fileName);
    expect(createResume).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ fileName }),
      }),
    );
  });
});
