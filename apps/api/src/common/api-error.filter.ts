import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Response } from 'express';
import { ApiError } from './api-error';

function isPrismaDatabaseUnavailable(exception: unknown) {
  if (!(exception instanceof Error)) return false;

  const maybePrismaError = exception as Error & { code?: string };
  const connectionErrorCodes = new Set(['P1000', 'P1001', 'P1002', 'P1008', 'P1017']);

  return (
    maybePrismaError.name === 'PrismaClientInitializationError' ||
    maybePrismaError.name === 'PrismaClientRustPanicError' ||
    (maybePrismaError.name === 'PrismaClientKnownRequestError' &&
      typeof maybePrismaError.code === 'string' &&
      connectionErrorCodes.has(maybePrismaError.code))
  );
}

@Catch()
export class ApiErrorFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();

    if (exception instanceof ApiError) {
      response.status(exception.getStatus()).json({
        code: exception.code,
        message: exception.message,
        details: exception.details,
      });
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const message =
        typeof body === 'object' && body && 'message' in body
          ? Array.isArray((body as { message: unknown }).message)
            ? (body as { message: string[] }).message.join('; ')
            : String((body as { message: unknown }).message)
          : exception.message;

      response.status(status).json({
        code: status === HttpStatus.UNAUTHORIZED ? 'UNAUTHORIZED' : 'VALIDATION_ERROR',
        message,
      });
      return;
    }

    if (isPrismaDatabaseUnavailable(exception)) {
      response.status(HttpStatus.SERVICE_UNAVAILABLE).json({
        code: 'DATABASE_ERROR',
        message: '数据库暂时不可用，请稍后重试或检查后端数据库配置',
      });
      return;
    }

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      code: 'UNKNOWN_ERROR',
      message: '服务器暂时无法处理请求',
    });
  }
}
