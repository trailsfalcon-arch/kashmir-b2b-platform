import {
  IsNumber,
  IsOptional,
  IsBoolean,
  IsDateString,
  Min,
} from 'class-validator';

export class UpdateRateCardDto {
  // ═══ Validity period ═══
  @IsDateString()
  @IsOptional()
  valid_from?: string | null;

  @IsDateString()
  @IsOptional()
  valid_to?: string | null;

  // ═══ Occupancy rates ═══

  @IsNumber()
  @Min(0)
  @IsOptional()
  single_rate?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  double_rate?: number;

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

  @IsBoolean()
  @IsOptional()
  is_active?: boolean;
}
