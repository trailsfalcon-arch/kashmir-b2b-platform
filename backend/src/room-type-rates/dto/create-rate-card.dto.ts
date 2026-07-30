import {
  IsUUID,
  IsNotEmpty,
  IsEnum,
  IsNumber,
  IsOptional,
  IsBoolean,
  IsString,
  IsDateString,
  Min,
} from 'class-validator';
import { MealPlan } from '../../common/enums';

export class CreateRateCardDto {
  @IsUUID()
  @IsNotEmpty()
  room_type_id: string;

  @IsEnum(MealPlan)
  @IsNotEmpty()
  meal_plan: MealPlan;

  @IsString()
  @IsOptional()
  rate_type?: string; // 'local' | 'outbound'

  // ═══ Validity period (both optional — null = no restriction) ═══
  // Format: YYYY-MM-DD
  // valid_from null = valid from start
  // valid_to null   = valid indefinitely
  @IsDateString()
  @IsOptional()
  valid_from?: string | null;

  @IsDateString()
  @IsOptional()
  valid_to?: string | null;

  // ═══ Occupancy rates ═══

  @IsNumber()
  @Min(0)
  single_rate: number;

  @IsNumber()
  @Min(0)
  double_rate: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  triple_rate?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  quad_rate?: number;

  // ═══ Additional charges ═══

  @IsNumber()
  @Min(0)
  @IsOptional()
  extra_bed_charge?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  child_with_bed_rate?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  child_no_bed_rate?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  infant_rate?: number;

  // ═══ Availability flags ═══

  @IsBoolean()
  @IsOptional()
  single_available?: boolean;

  @IsBoolean()
  @IsOptional()
  double_available?: boolean;

  @IsBoolean()
  @IsOptional()
  triple_available?: boolean;

  @IsBoolean()
  @IsOptional()
  quad_available?: boolean;
}
