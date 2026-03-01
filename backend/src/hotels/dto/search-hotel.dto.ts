import { IsString, IsOptional, IsNumber, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class SearchHotelDto {
  @IsString()
  @IsOptional()
  city?: string;

  @IsNumber()
  @IsOptional()
  @Min(0)
  @Max(5)
  @Type(() => Number)
  min_rating?: number;

  @IsString()
  @IsOptional()
  area?: string;
}
