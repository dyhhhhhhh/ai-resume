import { CanActivate, ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Response } from 'express';
import { ACCESS_TOKEN_COOKIE } from './auth.constants';
import { ApiError } from '../common/api-error';
import type { AuthenticatedRequest } from '../common/current-user.decorator';

interface JwtPayload {
  sub: string;
  username: string;
}

@Injectable()
export class AuthGuard implements CanActivate {
  @Inject(JwtService)
  private readonly jwtService!: JwtService;

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const response = context.switchToHttp().getResponse<Response>();
    const token = request.cookies?.[ACCESS_TOKEN_COOKIE];

    if (!token) {
      throw new ApiError('UNAUTHORIZED', '请先登录', 401);
    }

    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token, {
        secret: process.env.JWT_SECRET ?? 'local-dev-secret',
      });
      request.user = { id: payload.sub, username: payload.username };
      return true;
    } catch {
      response.clearCookie(ACCESS_TOKEN_COOKIE);
      throw new ApiError('UNAUTHORIZED', '登录已过期，请重新登录', 401);
    }
  }
}
