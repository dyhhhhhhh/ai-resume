import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ScoresModule } from '../scores/scores.module';
import { CompareController } from './compare.controller';
import { CompareService } from './compare.service';

@Module({
  imports: [AuthModule, ScoresModule],
  controllers: [CompareController],
  providers: [CompareService],
})
export class CompareModule {}
