import {
  IsString, IsNotEmpty, IsOptional, IsEnum, IsNumber, IsBoolean, IsInt,
  IsDateString, Min, Max, MaxLength, Matches, IsUUID, IsArray,
} from 'class-validator';
import { Type } from 'class-transformer';
import { VehicleType, TripType, VehicleAvailability } from '../../common/enums';

// ═══════════════════════════ VEHICLES ═══════════════════════════

export class CreateVehicleDto {
  @IsEnum(VehicleType)
  vehicle_type: VehicleType;

  @IsString() @IsNotEmpty() @MaxLength(120)
  make_model: string;

  @IsString() @IsNotEmpty() @MaxLength(20)
  @Matches(/^[A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{1,4}$/i, {
    message: 'registration_number must look like JK01AB1234',
  })
  registration_number: string;

  @IsInt() @Min(1) @Max(60) @Type(() => Number)
  seats: number;

  @IsBoolean() @IsOptional()
  has_ac?: boolean;

  @IsInt() @IsOptional() @Min(1990) @Max(2100) @Type(() => Number)
  year?: number;

  @IsArray() @IsOptional() @IsString({ each: true })
  photos?: string[];

  @IsString() @IsNotEmpty() @MaxLength(150)
  driver_name: string;

  @IsString() @IsNotEmpty()
  @Matches(/^(\+91)?[6-9]\d{9}$/, { message: 'driver_phone must be a valid Indian mobile number' })
  driver_phone: string;

  @IsString() @IsOptional() @MaxLength(40)
  driver_licence_number?: string;

  @IsString() @IsOptional() @MaxLength(100)
  current_base?: string;
}

export class UpdateVehicleDto {
  @IsEnum(VehicleType) @IsOptional() vehicle_type?: VehicleType;
  @IsString() @IsOptional() @MaxLength(120) make_model?: string;
  @IsInt() @IsOptional() @Min(1) @Max(60) @Type(() => Number) seats?: number;
  @IsBoolean() @IsOptional() has_ac?: boolean;
  @IsInt() @IsOptional() @Min(1990) @Max(2100) @Type(() => Number) year?: number;
  @IsArray() @IsOptional() @IsString({ each: true }) photos?: string[];
  @IsString() @IsOptional() @MaxLength(150) driver_name?: string;
  @IsString() @IsOptional() @Matches(/^(\+91)?[6-9]\d{9}$/) driver_phone?: string;
  @IsString() @IsOptional() @MaxLength(40) driver_licence_number?: string;
  @IsBoolean() @IsOptional() is_active?: boolean;
}

export class UpdateAvailabilityDto {
  @IsEnum(VehicleAvailability)
  availability: VehicleAvailability;

  @IsString() @IsOptional() @MaxLength(100)
  current_base?: string;
}

// ═══════════════════════════ ROUTES ═══════════════════════════

export class CreateRouteDto {
  @IsString() @IsNotEmpty() @MaxLength(100)
  from_location: string;

  @IsString() @IsOptional() @MaxLength(100)
  to_location?: string;

  @IsEnum(TripType) trip_type: TripType;
  @IsEnum(VehicleType) vehicle_type: VehicleType;

  @IsNumber() @Min(1) @Type(() => Number)
  rate: number;

  @IsNumber() @IsOptional() @Min(0) @Type(() => Number) extra_km_rate?: number;
  @IsInt() @IsOptional() @Min(0) @Type(() => Number) included_km?: number;
  @IsInt() @IsOptional() @Min(0) @Max(720) @Type(() => Number) estimated_hours?: number;
  @IsBoolean() @IsOptional() driver_allowance_included?: boolean;
  @IsBoolean() @IsOptional() tolls_and_permits_included?: boolean;
  @IsString() @IsOptional() @MaxLength(1000) notes?: string;
  @IsDateString() @IsOptional() valid_from?: string;
  @IsDateString() @IsOptional() valid_to?: string;
}

export class UpdateRouteDto {
  @IsNumber() @IsOptional() @Min(1) @Type(() => Number) rate?: number;
  @IsNumber() @IsOptional() @Min(0) @Type(() => Number) extra_km_rate?: number;
  @IsInt() @IsOptional() @Min(0) @Type(() => Number) included_km?: number;
  @IsInt() @IsOptional() @Min(0) @Max(720) @Type(() => Number) estimated_hours?: number;
  @IsBoolean() @IsOptional() driver_allowance_included?: boolean;
  @IsBoolean() @IsOptional() tolls_and_permits_included?: boolean;
  @IsString() @IsOptional() @MaxLength(1000) notes?: string;
  @IsDateString() @IsOptional() valid_from?: string;
  @IsDateString() @IsOptional() valid_to?: string;
  @IsBoolean() @IsOptional() is_active?: boolean;
}

// ═══════════════════════════ AGENT SEARCH ═══════════════════════════

export class SearchTransportDto {
  @IsString() @IsNotEmpty() @MaxLength(100)
  from_location: string;

  @IsString() @IsOptional() @MaxLength(100)
  to_location?: string;

  @IsEnum(TripType) @IsOptional() trip_type?: TripType;
  @IsEnum(VehicleType) @IsOptional() vehicle_type?: VehicleType;

  @IsDateString()
  travel_date: string;

  @IsInt() @IsOptional() @Min(1) @Type(() => Number)
  passengers?: number;
}

// ═══════════════════════════ BOOKINGS ═══════════════════════════

export class CreateTransportBookingDto {
  @IsUUID() route_id: string;

  @IsDateString() travel_date: string;
  @IsDateString() @IsOptional() return_date?: string;

  @IsString() @IsOptional() @Matches(/^\d{2}:\d{2}(:\d{2})?$/, { message: 'pickup_time must be HH:MM' })
  pickup_time?: string;

  @IsString() @IsOptional() @MaxLength(255) pickup_address?: string;

  @IsInt() @IsOptional() @Min(1) @Max(20) @Type(() => Number) vehicles_required?: number;
  @IsInt() @Min(1) @Max(200) @Type(() => Number) passengers: number;

  @IsString() @IsNotEmpty() @MaxLength(150) lead_passenger_name: string;
  @IsString() @IsOptional() @Matches(/^(\+91)?[6-9]\d{9}$/) lead_passenger_phone?: string;
  @IsString() @IsOptional() @MaxLength(1000) special_requests?: string;
}

export class AcceptTransportBookingDto {
  @IsUUID()
  vehicle_id: string;

  /** Private to the transporter: what they pay the driver or subcontractor. */
  @IsNumber() @IsOptional() @Min(0) @Type(() => Number)
  driver_payout?: number;
}

export class ReasonDto {
  @IsString() @IsNotEmpty() @MaxLength(500)
  reason: string;
}
