import {
  IsUUID,
  IsNotEmpty,
  IsDateString,
  IsNumber,
  IsString,
  IsOptional,
  IsEmail,
  IsEnum,
  Min,
  MaxLength,
} from 'class-validator';
import { MealPlan, OccupancyType } from '../../common/enums';

export class CreateBookingDto {
  @IsUUID()
  @IsNotEmpty()
  room_type_id: string;

  @IsEnum(MealPlan)
  @IsNotEmpty()
  meal_plan: MealPlan;

  @IsEnum(OccupancyType)
  @IsNotEmpty()
  occupancy_type: OccupancyType;

  @IsDateString()
  @IsNotEmpty()
  check_in: string;

  @IsDateString()
  @IsNotEmpty()
  check_out: string;

  @IsNumber()
  @Min(1)
  rooms: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  children_with_bed?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  children_no_bed?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  infants?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  extra_beds?: number;

  // Guest details
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  guest_name: string;

  @IsString()
  @IsNotEmpty()
  guest_phone: string;

  @IsEmail()
  @IsOptional()
  guest_email?: string;

  @IsString()
  @IsOptional()
  special_requests?: string;
}
