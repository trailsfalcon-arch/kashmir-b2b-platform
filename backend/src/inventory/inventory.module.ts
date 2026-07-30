import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';
import { Inventory } from './entities/inventory.entity';
import { RoomType } from '../room-types/entities/room-type.entity';
import { Hotel } from '../hotels/entities/hotel.entity';
import { RoomTypeRate } from '../room-type-rates/entities/room-type-rate.entity';
import { User } from '../users/entities/user.entity';
import { HotelsModule } from '../hotels/hotels.module';
import { AgentRatePlansModule } from '../agent-rate-plans/agent-rate-plans.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Inventory, RoomType, Hotel, RoomTypeRate, User]),
    HotelsModule,
    AgentRatePlansModule,
  ],
  controllers: [InventoryController],
  providers: [InventoryService],
  exports: [InventoryService],
})
export class InventoryModule {}
