import {
  IsUUID,
  IsNotEmpty,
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

export class CreateRatePlanDto {
  @IsUUID()
  @IsNotEmpty()
  agent_id: string;

  @IsUUID()
  @IsOptional()
  room_type_id?: string; // NULL = applies to all room types

  @IsEnum(RateType)
  @IsNotEmpty()
  rate_type: RateType;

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

  @IsString()
  @IsOptional()
  notes?: string;
}
