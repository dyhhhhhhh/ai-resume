import { Body, Controller, Get, Inject, Param, Post, Query, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser, type AuthenticatedUser } from '../common/current-user.decorator';
import { CreateScoreDto } from './dto';
import { ScoresService } from './scores.service';

function writeSse(response: Response, event: string, data: unknown) {
  response.write(`event: ${event}\n`);
  response.write(`data: ${JSON.stringify(data)}\n\n`);
}

@Controller('scores')
@UseGuards(AuthGuard)
export class ScoresController {
  @Inject(ScoresService)
  private readonly scoresService!: ScoresService;

  @Post()
  async prepare(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateScoreDto) {
    return { data: await this.scoresService.prepare(user, dto) };
  }

  @Get()
  async getScore(
    @CurrentUser() user: AuthenticatedUser,
    @Query('resumeId') resumeId: string,
    @Query('jobId') jobId?: string,
  ) {
    return { data: await this.scoresService.findScore(user, resumeId, jobId) };
  }

  @Get(':resumeId/stream')
  async stream(
    @CurrentUser() user: AuthenticatedUser,
    @Param('resumeId') resumeId: string,
    @Query('jobId') jobId: string,
    @Res() response: Response,
  ) {
    response.setHeader('Content-Type', 'text/event-stream');
    response.setHeader('Cache-Control', 'no-cache, no-transform');
    response.setHeader('Connection', 'keep-alive');

    for await (const event of this.scoresService.scoreStream(user, resumeId, jobId)) {
      if (response.writableEnded) return;
      writeSse(response, event.event, event.data);
    }
    response.end();
  }
}
