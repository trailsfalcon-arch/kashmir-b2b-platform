import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AgentPreferencesController } from './agent-preferences.controller';
import { AgentPreferencesService } from './agent-preferences.service';
import { PreferredHotel } from './entities/preferred-hotel.entity';

@Module({
  imports: [TypeOrmModule.forFeature([PreferredHotel])],
  controllers: [AgentPreferencesController],
  providers: [AgentPreferencesService],
  exports: [AgentPreferencesService],
})
export class AgentPreferencesModule {}
