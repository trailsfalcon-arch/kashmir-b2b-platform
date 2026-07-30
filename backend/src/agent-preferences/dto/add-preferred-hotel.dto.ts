import { IsUUID, IsNotEmpty, IsOptional, IsString, IsNumber, Min } from 'class-validator';

export class AddPreferredHotelDto {
  @IsUUID()
  @IsNotEmpty()
  hotel_id: string;

  @IsString()
  @IsOptional()
  destination?: string;

  @IsString()
  @IsOptional()
  notes?: string;

  @IsNumber()
  @Min(0)
  @IsOptional()
  priority?: number;
}
