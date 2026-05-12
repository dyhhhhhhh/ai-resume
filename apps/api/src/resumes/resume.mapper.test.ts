import { describe, expect, it } from 'vitest';
import { toResumeDto } from './resume.mapper';

describe('toResumeDto', () => {
  it('restores UTF-8 Chinese file names for existing mojibake rows', () => {
    const fileName = '戴颖恒-前端-简历.pdf';
    const mojibakeFileName = Buffer.from(fileName, 'utf8').toString('latin1');
    const dto = toResumeDto({
      id: 'resume-1',
      userId: 'user-1',
      fileName: mojibakeFileName,
      storagePath: 'user-1/resume.pdf',
      thumbnailPath: null,
      rawText: '',
      cleanedText: '',
      parseStatus: 'parsed',
      extractStatus: 'uploaded',
      uploadedAt: new Date('2026-05-12T00:00:00.000Z'),
      updatedAt: new Date('2026-05-12T00:00:00.000Z'),
      candidateProfile: null,
      scores: [],
    });

    expect(dto.fileName).toBe(fileName);
  });
});
