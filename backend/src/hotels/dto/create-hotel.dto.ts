import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsArray,
  IsIn,
  Min,
  Max,
  MaxLength,
} from 'class-validator';

const VALID_ACCOMMODATION_TYPES = [
  'hotel', 'resort', 'houseboat', 'camp',
  'guesthouse', 'homestay', 'villa', 'heritage', 'boutique', 'hostel',
];

export class CreateHotelDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  hotel_name: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  city: string;

  @IsString()
  @IsOptional()
  @MaxLength(150)
  area?: string;

  @IsString()
  @IsNotEmpty()
  address: string;

  @IsNumber()
  @IsOptional()
  latitude?: number;

  @IsNumber()
  @IsOptional()
  longitude?: number;

  @IsNumber()
  @Min(0)
  @Max(5)
  @IsOptional()
  star_rating?: number;

  // ═══ Accommodation Type ═══
  @IsString()
  @IsOptional()
  @IsIn(VALID_ACCOMMODATION_TYPES)
  accommodation_type?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsArray()
  @IsOptional()
  amenities?: string[];

  @IsString()
  @IsOptional()
  contact_phone?: string;

  @IsString()
  @IsOptional()
  contact_email?: string;

  @IsString()
  @IsOptional()
  check_in_time?: string;

  @IsString()
  @IsOptional()
  check_out_time?: string;

  @IsString()
  @IsOptional()
  cancellation_policy?: string;
}
