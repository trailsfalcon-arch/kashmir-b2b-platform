import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HotelsController } from './hotels.controller';
import { HotelsService } from './hotels.service';
import { Hotel } from './entities/hotel.entity';
import { CategoryUpgradeRequest } from './entities/category-upgrade-request.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Hotel, CategoryUpgradeRequest])],
  controllers: [HotelsController],
  providers: [HotelsService],
  exports: [HotelsService],
})
export class HotelsModule {}
