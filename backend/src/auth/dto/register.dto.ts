import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsArray,
  MinLength,
  MaxLength,
  Matches,
} from 'class-validator';
import { UserRole } from '../../common/enums';
import { AgentType } from '../../users/entities/user.entity';

export class RegisterDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/^(\+91)?[6-9]\d{9}$/, {
    message: 'Phone must be a valid Indian mobile number',
  })
  phone: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  password: string;

  @IsEnum(UserRole, {
    message: 'Role must be either agent or hotel',
  })
  @IsNotEmpty()
  role: UserRole;

  @IsString()
  @IsOptional()
  @MaxLength(255)
  company_name?: string;

  @IsOptional()
  agent_type?: AgentType;

  @IsString()
  @IsOptional()
  @MaxLength(255)
  state?: string;

  @IsString()
  @IsOptional()
  @MaxLength(255)
  home_state?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  city?: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  address?: string;

  @IsString()
  @IsOptional()
  gst_number?: string;

  @IsOptional()
  @IsArray()
  destinations_served?: string[];

  @IsOptional()
  @IsArray()
  subscribed_states?: string[];

  // ── Hotel-specific fields ──

  @IsString()
  @IsOptional()
  hotel_star_rating?: string;

  @IsString()
  @IsOptional()
  hotel_registration_number?: string;

  @IsString()
  @IsOptional()
  hotel_area?: string;

  @IsString()
  @IsOptional()
  @MaxLength(150)
  owner_name?: string;

  @IsString()
  @IsOptional()
  owner_phone?: string;

  @IsString()
  @IsOptional()
  owner_email?: string;

  @IsString()
  @IsOptional()
  @MaxLength(150)
  manager_name?: string;

  @IsString()
  @IsOptional()
  manager_phone?: string;

  @IsString()
  @IsOptional()
  reservation_phone?: string;

  @IsString()
  @IsOptional()
  reservation_email?: string;
}
