import { IsEnum, IsNotEmpty, IsOptional, IsNumber } from 'class-validator';
import { DocumentType } from '../../common/enums';

export class UploadDocumentDto {
  @IsEnum(DocumentType)
  @IsNotEmpty()
  document_type: DocumentType;

  @IsNumber()
  @IsOptional()
  gps_latitude?: number;

  @IsNumber()
  @IsOptional()
  gps_longitude?: number;
}
