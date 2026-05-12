import { IsString, MinLength } from 'class-validator';

export class CreateScoreDto {
  @IsString()
  @MinLength(1)
  resumeId!: string;

  @IsString()
  @MinLength(1)
  jobId!: string;
}
