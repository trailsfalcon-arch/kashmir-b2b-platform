import {
  IsString, IsNotEmpty, IsEmail, IsOptional, MaxLength, Matches, IsBoolean,
} from 'class-validator';

/**
 * Admin creates the property record after a call or site visit, then invites
 * the owner to take it over. The hotel only has to set a password and fill in
 * rates, rather than re-typing everything the ops team already collected.
 */
export class InviteHotelDto {
  // ── Property ──
  @IsString()
  @IsNotEmpty({ message: 'hotel_name is required' })
  @MaxLength(255)
  hotel_name: string;

  @IsString()
  @IsNotEmpty({ message: 'city is required' })
  @MaxLength(100)
  city: string;

  @IsString()
  @IsOptional()
  @MaxLength(150)
  area?: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  address?: string;

  @IsString()
  @IsOptional()
  @MaxLength(30)
  market_category?: string;

  @IsString()
  @IsOptional()
  @MaxLength(50)
  accommodation_type?: string;

  // ── Owner contact ──
  @IsString()
  @IsNotEmpty({ message: 'owner_name is required' })
  @MaxLength(150)
  owner_name: string;

  @IsEmail({}, { message: 'owner_email must be a valid email' })
  @IsNotEmpty()
  owner_email: string;

  @IsString()
  @IsNotEmpty({ message: 'owner_phone is required' })
  @Matches(/^(\+91)?[6-9]\d{9}$/, {
    message: 'owner_phone must be a valid Indian mobile number',
  })
  owner_phone: string;

  /**
   * Ops has met or spoken to this property, so the invite can carry that
   * vouching through. Defaults to true because that is the premise of this
   * flow; set false to make them go through document verification first.
   */
  @IsBoolean()
  @IsOptional()
  mark_verified?: boolean;
}
