import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RoomTypeRatesController } from './room-type-rates.controller';
import { RoomTypeRatesService } from './room-type-rates.service';
import { RoomTypeRate } from './entities/room-type-rate.entity';
import { RoomType } from '../room-types/entities/room-type.entity';
import { HotelsModule } from '../hotels/hotels.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([RoomTypeRate, RoomType]),
    HotelsModule,
  ],
  controllers: [RoomTypeRatesController],
  providers: [RoomTypeRatesService],
  exports: [RoomTypeRatesService],
})
export class RoomTypeRatesModule {}
