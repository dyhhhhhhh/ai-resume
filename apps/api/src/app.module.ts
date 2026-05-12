import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { AiModule } from './ai/ai.module';
import { CompareModule } from './compare/compare.module';
import { HealthController } from './health.controller';
import { JobsModule } from './jobs/jobs.module';
import { PrismaModule } from './prisma/prisma.module';
import { ResumesModule } from './resumes/resumes.module';
import { ScoresModule } from './scores/scores.module';
import { StorageModule } from './storage/storage.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    StorageModule,
    AiModule,
    ResumesModule,
    JobsModule,
    ScoresModule,
    CompareModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
