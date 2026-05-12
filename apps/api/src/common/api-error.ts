import { HttpException, HttpStatus } from '@nestjs/common';
import type { ErrorCode } from '@ai-resume/shared';

export class ApiError extends HttpException {
  constructor(
    public readonly code: ErrorCode,
    message: string,
    status: HttpStatus = HttpStatus.BAD_REQUEST,
    public readonly details?: unknown,
  ) {
    super({ code, message, details }, status);
  }
}
