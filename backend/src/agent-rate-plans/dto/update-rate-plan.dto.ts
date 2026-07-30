import {
  IsOptional,
  IsEnum,
  IsNumber,
  IsString,
  IsDateString,
  IsBoolean,
  Min,
  Max,
} from 'class-validator';
import { RateType } from '../../common/enums';

export class UpdateRatePlanDto {
  @IsEnum(RateType)
  @IsOptional()
  rate_type?: RateType;

  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  discount_percent?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  flat_rate?: number;

  @IsDateString()
  @IsOptional()
  valid_from?: string;

  @IsDateString()
  @IsOptional()
  valid_to?: string;

  @IsBoolean()
  @IsOptional()
  is_active?: boolean;

  @IsString()
  @IsOptional()
  notes?: string;
}
