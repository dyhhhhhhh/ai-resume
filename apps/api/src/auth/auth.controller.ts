import { Body, Controller, Get, Inject, Post, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { AuthCredentialsDto } from './dto';
import { ACCESS_TOKEN_COOKIE } from './auth.constants';
import { AuthGuard } from './auth.guard';
import { AuthService } from './auth.service';
import { CurrentUser, type AuthenticatedUser } from '../common/current-user.decorator';

function cookieOptions() {
  const isProduction = process.env.NODE_ENV === 'production';
  const domain = process.env.COOKIE_DOMAIN || undefined;
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? ('none' as const) : ('lax' as const),
    domain,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

@Controller('auth')
export class AuthController {
  @Inject(AuthService)
  private readonly authService!: AuthService;

  @Post('register')
  async register(@Body() dto: AuthCredentialsDto, @Res({ passthrough: true }) response: Response) {
    const user = await this.authService.register(dto.username, dto.password);
    const token = await this.authService.signToken(user);
    response.cookie(ACCESS_TOKEN_COOKIE, token, cookieOptions());
    return { data: user };
  }

  @Post('login')
  async login(@Body() dto: AuthCredentialsDto, @Res({ passthrough: true }) response: Response) {
    const user = await this.authService.validateLogin(dto.username, dto.password);
    const token = await this.authService.signToken(user);
    response.cookie(ACCESS_TOKEN_COOKIE, token, cookieOptions());
    return { data: user };
  }

  @Post('logout')
  @UseGuards(AuthGuard)
  logout(@Res({ passthrough: true }) response: Response) {
    response.clearCookie(ACCESS_TOKEN_COOKIE, { path: '/' });
    return { data: { ok: true } };
  }

  @Get('me')
  @UseGuards(AuthGuard)
  me(@CurrentUser() user: AuthenticatedUser) {
    return { data: user };
  }
}
