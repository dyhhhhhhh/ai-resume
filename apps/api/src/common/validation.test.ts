import { describe, expect, it } from 'vitest';
import { assertPdfFile } from './validation';

describe('assertPdfFile', () => {
  it('accepts real PDF uploads by extension and MIME type', () => {
    expect(() =>
      assertPdfFile({ originalname: 'resume.pdf', mimetype: 'application/pdf' }),
    ).not.toThrow();
  });

  it('rejects non-PDF files even when the file name is present', () => {
    expect(() =>
      assertPdfFile({ originalname: 'resume.docx', mimetype: 'application/vnd.openxmlformats' }),
    ).toThrow('只允许上传 PDF 文件');
  });

  it('rejects mismatched MIME types to avoid disguised uploads', () => {
    expect(() =>
      assertPdfFile({ originalname: 'resume.pdf', mimetype: 'text/plain' }),
    ).toThrow('只允许上传 PDF 文件');
  });
});
