import {
  IsUUID,
  IsNumber,
  Min,
  Max,
  IsOptional,
  IsArray,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateReviewDto {
  @IsUUID()
  booking_id: string;

  @IsNumber()
  @Min(1)
  @Max(5)
  rating_overall: number;

  @IsNumber()
  @Min(1)
  @Max(5)
  rating_cleanliness: number;

  @IsNumber()
  @Min(1)
  @Max(5)
  rating_service: number;

  @IsNumber()
  @Min(1)
  @Max(5)
  rating_amenity_accuracy: number;

  @IsNumber()
  @Min(1)
  @Max(5)
  rating_value: number;

  @IsNumber()
  @Min(1)
  @Max(5)
  rating_location: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  confirmed_amenities?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  missing_amenities?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  comments?: string;
}
