import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AgentRatePlansController } from './agent-rate-plans.controller';
import { AgentRatePlansService } from './agent-rate-plans.service';
import { AgentRatePlan } from './entities/agent-rate-plan.entity';
import { HotelsModule } from '../hotels/hotels.module';

@Module({
  imports: [TypeOrmModule.forFeature([AgentRatePlan]), HotelsModule],
  controllers: [AgentRatePlansController],
  providers: [AgentRatePlansService],
  exports: [AgentRatePlansService],
})
export class AgentRatePlansModule {}
