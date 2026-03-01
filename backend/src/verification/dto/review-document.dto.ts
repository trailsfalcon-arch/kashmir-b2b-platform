import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class ReviewDocumentDto {
  @IsBoolean()
  @IsNotEmpty()
  is_approved: boolean;

  @IsString()
  @IsOptional()
  admin_notes?: string;
}
