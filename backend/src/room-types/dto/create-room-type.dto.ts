import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsEnum,
  IsArray,
  Min,
  MaxLength,
} from 'class-validator';
import { MealPlan } from '../../common/enums';

export class CreateRoomTypeDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsNumber()
  @Min(1)
  total_rooms: number;

  @IsNumber()
  @Min(1)
  @IsOptional()
  max_adults?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  max_children?: number;

  @IsNumber()
  @Min(0)
  base_price: number;

  @IsEnum(MealPlan)
  @IsOptional()
  meal_plan?: MealPlan;

  @IsArray()
  @IsOptional()
  amenities?: string[];
}
