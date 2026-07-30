import { IsOptional, IsString, IsNumber, Min } from 'class-validator';

export class HotelConfirmBookingDto {
  @IsString()
  @IsOptional()
  hotel_notes?: string;

  // Spot discount: hotel can adjust rate downward
  @IsNumber()
  @Min(0)
  @IsOptional()
  adjusted_rate_per_night?: number;

  @IsString()
  @IsOptional()
  discount_reason?: string;
}
