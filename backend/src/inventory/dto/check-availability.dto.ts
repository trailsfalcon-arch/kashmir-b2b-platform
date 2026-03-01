import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsDateString,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CheckAvailabilityDto {
  @IsString()
  @IsNotEmpty()
  city: string;

  @IsDateString()
  @IsNotEmpty()
  check_in: string; // YYYY-MM-DD

  @IsDateString()
  @IsNotEmpty()
  check_out: string; // YYYY-MM-DD

  @IsNumber()
  @Min(1)
  @Type(() => Number)
  rooms: number;

  @IsNumber()
  @IsOptional()
  @Min(1)
  @Type(() => Number)
  adults?: number;
}
