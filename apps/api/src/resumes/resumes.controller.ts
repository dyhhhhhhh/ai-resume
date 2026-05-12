import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser, type AuthenticatedUser } from '../common/current-user.decorator';
import { ResumeListQueryDto, UpdateCandidateProfileDto } from './dto';
import { ResumesService } from './resumes.service';

function writeSse(response: Response, event: string, data: unknown) {
  response.write(`event: ${event}\n`);
  response.write(`data: ${JSON.stringify(data)}\n\n`);
}

@Controller('resumes')
@UseGuards(AuthGuard)
export class ResumesController {
  @Inject(ResumesService)
  private readonly resumesService!: ResumesService;

  @Post('upload')
  @UseInterceptors(FilesInterceptor('files', 10))
  async upload(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    const resumes = await this.resumesService.upload(user, files ?? []);
    return { data: resumes };
  }

  @Get()
  async list(@CurrentUser() user: AuthenticatedUser, @Query() query: ResumeListQueryDto) {
    return { data: await this.resumesService.list(user, query) };
  }

  @Get(':id')
  async detail(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return { data: await this.resumesService.detail(user, id) };
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateCandidateProfileDto,
  ) {
    return { data: await this.resumesService.updateProfile(user, id, dto) };
  }

  @Get(':id/file')
  async file(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Res() response: Response) {
    const signedUrl = await this.resumesService.getSignedFileUrl(user, id);
    response.redirect(signedUrl);
  }

  @Get(':id/extract/stream')
  async extractStream(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Res() response: Response,
  ) {
    response.setHeader('Content-Type', 'text/event-stream');
    response.setHeader('Cache-Control', 'no-cache, no-transform');
    response.setHeader('Connection', 'keep-alive');

    for await (const event of this.resumesService.extractStream(user, id)) {
      if (response.writableEnded) return;
      writeSse(response, event.event, event.data);
    }
    response.end();
  }
}
