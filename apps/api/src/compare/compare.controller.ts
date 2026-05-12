import { Body, Controller, Inject, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser, type AuthenticatedUser } from '../common/current-user.decorator';
import { CompareCandidatesDto, CompareJobsDto } from './dto';
import { CompareService } from './compare.service';

@Controller('compare')
@UseGuards(AuthGuard)
export class CompareController {
  @Inject(CompareService)
  private readonly compareService!: CompareService;

  @Post('candidates')
  async candidates(@CurrentUser() user: AuthenticatedUser, @Body() dto: CompareCandidatesDto) {
    return { data: await this.compareService.compareCandidates(user, dto) };
  }

  @Post('jobs')
  async jobs(@CurrentUser() user: AuthenticatedUser, @Body() dto: CompareJobsDto) {
    return { data: await this.compareService.compareJobs(user, dto) };
  }
}
