import { Body, Controller, Delete, Get, Inject, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser, type AuthenticatedUser } from '../common/current-user.decorator';
import { JobDescriptionDto, UpdateJobDescriptionDto } from './dto';
import { JobsService } from './jobs.service';

@Controller('jobs')
@UseGuards(AuthGuard)
export class JobsController {
  @Inject(JobsService)
  private readonly jobsService!: JobsService;

  @Post()
  async create(@CurrentUser() user: AuthenticatedUser, @Body() dto: JobDescriptionDto) {
    return { data: await this.jobsService.create(user, dto) };
  }

  @Get()
  async list(@CurrentUser() user: AuthenticatedUser) {
    return { data: await this.jobsService.list(user) };
  }

  @Get(':id')
  async detail(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return { data: await this.jobsService.detail(user, id) };
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateJobDescriptionDto,
  ) {
    return { data: await this.jobsService.update(user, id, dto) };
  }

  @Delete(':id')
  async remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return { data: await this.jobsService.remove(user, id) };
  }
}
