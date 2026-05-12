import bcrypt from 'bcryptjs';
import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { ApiError } from '../common/api-error';

@Injectable()
export class AuthService {
  @Inject(PrismaService)
  private readonly prisma!: PrismaService;

  @Inject(JwtService)
  private readonly jwtService!: JwtService;

  async register(username: string, password: string) {
    const existing = await this.prisma.user.findUnique({ where: { username } });
    if (existing) {
      throw new ApiError('VALIDATION_ERROR', '用户名已存在');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await this.prisma.user.create({
      data: { username, passwordHash },
      select: { id: true, username: true, createdAt: true },
    });
    return user;
  }

  async validateLogin(username: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { username } });
    if (!user) {
      throw new ApiError('UNAUTHORIZED', '用户名或密码错误', 401);
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      throw new ApiError('UNAUTHORIZED', '用户名或密码错误', 401);
    }

    return { id: user.id, username: user.username };
  }

  async signToken(user: { id: string; username: string }) {
    return this.jwtService.signAsync({ sub: user.id, username: user.username });
  }
}
