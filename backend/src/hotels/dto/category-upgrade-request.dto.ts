import { IsString, IsNotEmpty, IsOptional, MaxLength } from 'class-validator';

export class RequestCategoryUpgradeDto {
  @IsString()
  @IsNotEmpty({ message: 'requested_category is required' })
  requested_category: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reason?: string;
}
