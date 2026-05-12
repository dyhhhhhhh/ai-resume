import { ArrayMaxSize, ArrayMinSize, IsArray, IsString, MinLength } from 'class-validator';

export class CompareCandidatesDto {
  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(3)
  @IsString({ each: true })
  resumeIds!: string[];
}

export class CompareJobsDto {
  @IsString()
  @MinLength(1)
  resumeId!: string;

  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  jobIds!: string[];
}
