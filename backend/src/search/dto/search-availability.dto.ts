import {
  IsString,
  IsNotEmpty,
  IsDateString,
  IsNumber,
  IsOptional,
  IsEnum,
  IsBoolean,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { MealPlan, OccupancyType } from '../../common/enums';

export class SearchAvailabilityDto {
  // Where
  @IsString()
  @IsNotEmpty()
  city: string; // Srinagar, Pahalgam, Gulmarg, etc.

  // When
  @IsDateString()
  @IsNotEmpty()
  check_in: string;

  @IsDateString()
  @IsNotEmpty()
  check_out: string;

  // How many
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  rooms: number;

  // Meal plan filter (optional — if not set, shows all available plans)
  @IsEnum(MealPlan)
  @IsOptional()
  meal_plan?: MealPlan;

  // Occupancy filter (optional — if not set, shows all available occupancies)
  @IsEnum(OccupancyType)
  @IsOptional()
  occupancy_type?: OccupancyType;

  // Price range filters
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  min_price?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  max_price?: number;

  // Star rating filter
  @IsNumber()
  @Min(1)
  @Max(5)
  @IsOptional()
  @Type(() => Number)
  star_rating?: number;

  // Show only preferred hotels
  @IsBoolean()
  @IsOptional()
  @Type(() => Boolean)
  preferred_only?: boolean;

  // Hotel name search
  @IsString()
  @IsOptional()
  hotel_name?: string;

  // Sort: 'price_asc', 'price_desc', 'rating', 'name'
  @IsString()
  @IsOptional()
  sort_by?: string;
}
