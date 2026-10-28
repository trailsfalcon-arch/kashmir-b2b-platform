import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';
import { Booking } from './entities/booking.entity';
import { Inventory } from '../inventory/entities/inventory.entity';
import { RoomType } from '../room-types/entities/room-type.entity';
import { Hotel } from '../hotels/entities/hotel.entity';
import { User } from '../users/entities/user.entity';
import { AgentRatePlansModule } from '../agent-rate-plans/agent-rate-plans.module';
import { RoomTypeRatesModule } from '../room-type-rates/room-type-rates.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Booking, Inventory, RoomType, Hotel, User]),
    AgentRatePlansModule,
    RoomTypeRatesModule,
    NotificationsModule,
  ],
  controllers: [BookingsController],
  providers: [BookingsService],
  exports: [BookingsService],
})
export class BookingsModule {}
