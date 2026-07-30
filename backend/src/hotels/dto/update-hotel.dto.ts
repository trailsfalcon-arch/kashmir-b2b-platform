import {
  IsString,
  IsOptional,
  IsNumber,
  IsInt,
  IsArray,
  IsBoolean,
  IsObject,
  IsIn,
  Min,
  Max,
  MaxLength,
} from 'class-validator';

const VALID_ACCOMMODATION_TYPES = [
  'hotel', 'resort', 'houseboat', 'shikara', 'camp',
  'guesthouse', 'homestay', 'villa', 'heritage', 'boutique', 'hostel',
];

const VALID_MARKET_CATEGORIES = [
  'budget', 'standard', 'deluxe', 'premium', 'luxury',
];

export class UpdateHotelDto {
  @IsString()
  @IsOptional()
  @MaxLength(255)
  hotel_name?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  city?: string;

  @IsString()
  @IsOptional()
  area?: string;

  @IsString()
  @IsOptional()
  address?: string;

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

  // ═══ Market Category (pricing tier only) ═══
  @IsString()
  @IsOptional()
  @IsIn(VALID_MARKET_CATEGORIES)
  market_category?: string;

  @IsString()
  @IsOptional()
  hotel_category?: string;

  @IsString()
  @IsOptional()
  platform_category?: string;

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

  @IsString()
  @IsOptional()
  child_policy?: string;

  @IsString()
  @IsOptional()
  pet_policy?: string;

  @IsString()
  @IsOptional()
  cover_image_url?: string;

  @IsArray()
  @IsOptional()
  images?: string[];

  @IsArray()
  @IsOptional()
  videos?: string[];

  @IsArray()
  @IsOptional()
  geo_verification_photos?: string[];

  @IsString()
  @IsOptional()
  state?: string;

  @IsBoolean()
  @IsOptional()
  outbound_visible?: boolean;

  // ═══ Property Information ═══

  @IsInt()
  @IsOptional()
  @Min(1)
  total_rooms?: number;

  @IsInt()
  @IsOptional()
  @Min(1)
  total_floors?: number;

  @IsInt()
  @IsOptional()
  year_established?: number;

  @IsInt()
  @IsOptional()
  @Min(0)
  parking_capacity?: number;

  // ═══ Accessibility ═══

  @IsBoolean()
  @IsOptional()
  has_lift?: boolean;

  @IsBoolean()
  @IsOptional()
  has_wheelchair_access?: boolean;

  @IsBoolean()
  @IsOptional()
  has_ramp?: boolean;

  @IsInt()
  @IsOptional()
  @Min(0)
  accessible_rooms?: number;

  // ═══ Structured Amenities ═══

  @IsObject()
  @IsOptional()
  amenities_structured?: Record<string, string[]>;

// ═══ Verification Documents ═══

  @IsArray()
  @IsOptional()
  verification_documents?: Array<{
    type: string;
    label: string;
    url: string;
    public_id: string;
    uploaded_at: string;
  }>;

  // ═══ Platform Score (auto-calculated) ═══

  @IsNumber()
  @IsOptional()
  platform_score?: number;

  @IsObject()
  @IsOptional()
  platform_score_breakdown?: Record<string, number>;
}
