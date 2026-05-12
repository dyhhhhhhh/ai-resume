import { Transform } from 'class-transformer';
import { IsArray, IsOptional, IsString, MinLength } from 'class-validator';

export class JobDescriptionDto {
  @IsString()
  @MinLength(1)
  title!: string;

  @IsString()
  @MinLength(1)
  description!: string;

  @IsOptional()
  @Transform(({ value }) => (Array.isArray(value) ? value : []))
  @IsArray()
  requiredSkills?: string[];

  @IsOptional()
  @Transform(({ value }) => (Array.isArray(value) ? value : []))
  @IsArray()
  bonusSkills?: string[];
}

export class UpdateJobDescriptionDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  title?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  description?: string;

  @IsOptional()
  @Transform(({ value }) => (Array.isArray(value) ? value : []))
  @IsArray()
  requiredSkills?: string[];

  @IsOptional()
  @Transform(({ value }) => (Array.isArray(value) ? value : []))
  @IsArray()
  bonusSkills?: string[];
}
