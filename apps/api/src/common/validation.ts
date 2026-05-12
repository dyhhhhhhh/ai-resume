import { ApiError } from './api-error';

export function assertPdfFile(file: { originalname: string; mimetype: string }) {
  const hasPdfExtension = file.originalname.toLowerCase().endsWith('.pdf');
  const hasPdfMime = file.mimetype === 'application/pdf' || file.mimetype === 'application/x-pdf';

  if (!hasPdfExtension || !hasPdfMime) {
    throw new ApiError('VALIDATION_ERROR', '只允许上传 PDF 文件');
  }
}

export function requireConfig(name: string, value: string | undefined) {
  if (!value) {
    throw new ApiError('CONFIGURATION_ERROR', `缺少后端环境变量 ${name}`);
  }
  return value;
}
