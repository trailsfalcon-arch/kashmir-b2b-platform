import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { HotelInvitesService } from './hotel-invites.service';
import { User } from '../users/entities/user.entity';
import { Hotel } from '../hotels/entities/hotel.entity';
import { Booking } from '../bookings/entities/booking.entity';
import { NotificationsModule } from '../notifications/notifications.module';
import { HotelsModule } from '../hotels/hotels.module';
import { EmailModule } from '../email/email.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Hotel, Booking]),
    NotificationsModule,
    HotelsModule,
    EmailModule,
  ],
  controllers: [AdminController],
  providers: [AdminService, HotelInvitesService],
})
export class AdminModule {}
