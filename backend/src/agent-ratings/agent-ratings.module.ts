import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AgentRatingsController } from './agent-ratings.controller';
import { AgentRatingsService } from './agent-ratings.service';
import { AgentRating } from './entities/agent-rating.entity';
import { Booking } from '../bookings/entities/booking.entity';
import { Hotel } from '../hotels/entities/hotel.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([AgentRating, Booking, Hotel]),
  ],
  controllers: [AgentRatingsController],
  providers: [AgentRatingsService],
  exports: [AgentRatingsService],
})
export class AgentRatingsModule {}
