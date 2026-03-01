import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsBoolean,
  IsUUID,
  Min,
  IsDateString,
} from 'class-validator';

export class SetInventoryDto {
  @IsUUID()
  @IsNotEmpty()
  room_type_id: string;

  @IsDateString()
  @IsNotEmpty()
  start_date: string; // YYYY-MM-DD

  @IsDateString()
  @IsNotEmpty()
  end_date: string; // YYYY-MM-DD

  @IsNumber()
  @Min(0)
  available_rooms: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  price_override?: number;

  @IsBoolean()
  @IsOptional()
  is_closed?: boolean;

  @IsNumber()
  @IsOptional()
  @Min(1)
  min_nights?: number;
}
