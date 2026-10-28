import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AgentRatePlansController } from './agent-rate-plans.controller';
import { AgentRatePlansService } from './agent-rate-plans.service';
import { AgentRatePlan } from './entities/agent-rate-plan.entity';
import { RoomType } from '../room-types/entities/room-type.entity';
import { User } from '../users/entities/user.entity';
import { HotelsModule } from '../hotels/hotels.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([AgentRatePlan, RoomType, User]),
    HotelsModule,
  ],
  controllers: [AgentRatePlansController],
  providers: [AgentRatePlansService],
  exports: [AgentRatePlansService],
})
export class AgentRatePlansModule {}
