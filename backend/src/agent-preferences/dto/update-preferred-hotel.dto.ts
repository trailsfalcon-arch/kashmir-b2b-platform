import { IsOptional, IsString, IsNumber, Min, Max, MaxLength } from 'class-validator';

export class UpdatePreferredHotelDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  priority?: number;
}
