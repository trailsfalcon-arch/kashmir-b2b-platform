import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SearchController } from './search.controller';
import { SearchService } from './search.service';
import { Hotel } from '../hotels/entities/hotel.entity';
import { RoomType } from '../room-types/entities/room-type.entity';
import { Inventory } from '../inventory/entities/inventory.entity';
import { RoomTypeRate } from '../room-type-rates/entities/room-type-rate.entity';
import { AgentRatePlansModule } from '../agent-rate-plans/agent-rate-plans.module';
import { AgentPreferencesModule } from '../agent-preferences/agent-preferences.module';
import { User } from '../users/entities/user.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Hotel, RoomType, Inventory, RoomTypeRate, User]),
    AgentRatePlansModule,
    AgentPreferencesModule,
  ],
  controllers: [SearchController],
  providers: [SearchService],
  exports: [SearchService],
})
export class SearchModule {}
