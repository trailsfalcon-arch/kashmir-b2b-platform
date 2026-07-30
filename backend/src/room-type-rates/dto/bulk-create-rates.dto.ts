import { IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { CreateRateCardDto } from './create-rate-card.dto';

export class BulkCreateRatesDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateRateCardDto)
  rates: CreateRateCardDto[];
}
