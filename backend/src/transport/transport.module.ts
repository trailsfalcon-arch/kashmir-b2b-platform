import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TransportController } from './transport.controller';
import { TransportService } from './transport.service';
import { Vehicle } from './entities/vehicle.entity';
import { TransportRoute } from './entities/transport-route.entity';
import { TransportBooking } from './entities/transport-booking.entity';
import { PlatformSettingsModule } from '../platform-settings/platform-settings.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Vehicle, TransportRoute, TransportBooking]),
    PlatformSettingsModule,
  ],
  controllers: [TransportController],
  providers: [TransportService],
  exports: [TransportService],
})
export class TransportModule {}
