import {
  IsUUID,
  IsNumber,
  Min,
  Max,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateAgentRatingDto {
  @IsUUID()
  booking_id: string;

  @IsNumber()
  @Min(1)
  @Max(5)
  rating_payment: number;

  @IsNumber()
  @Min(1)
  @Max(5)
  rating_guest_quality: number;

  @IsNumber()
  @Min(1)
  @Max(5)
  rating_communication: number;

  @IsNumber()
  @Min(1)
  @Max(5)
  rating_booking_accuracy: number;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  comments?: string;
}
