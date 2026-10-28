import { join } from 'path';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import databaseConfig from './config/database.config';
import jwtConfig from './config/jwt.config';
import appConfig from './config/app.config';
import emailConfig from './config/email.config';
import cloudinaryConfig from './config/cloudinary.config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { VerificationModule } from './verification/verification.module';
import { HotelsModule } from './hotels/hotels.module';
import { RoomTypesModule } from './room-types/room-types.module';
import { RoomTypeRatesModule } from './room-type-rates/room-type-rates.module';
import { InventoryModule } from './inventory/inventory.module';
import { PlatformSettingsModule } from './platform-settings/platform-settings.module';
import { AgentPreferencesModule } from './agent-preferences/agent-preferences.module';
import { AgentRatePlansModule } from './agent-rate-plans/agent-rate-plans.module';
import { BookingsModule } from './bookings/bookings.module';
import { SearchModule } from './search/search.module';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { ReportsModule } from './reports/reports.module';
import { AdminModule } from './admin/admin.module';
import { NotificationsModule } from './notifications/notifications.module';
import { EmailModule } from './email/email.module';
import { ReviewsModule } from './reviews/reviews.module';
import { UploadModule } from './upload/upload.module';
import { AgentRatingsModule } from './agent-ratings/agent-ratings.module';
import { TransportModule } from './transport/transport.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [databaseConfig, jwtConfig, appConfig, emailConfig, cloudinaryConfig],
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('database.host'),
        port: configService.get<number>('database.port'),
        username: configService.get<string>('database.username'),
        password: configService.get<string>('database.password'),
        database: configService.get<string>('database.database'),
        autoLoadEntities: true,
        // Read from database.config, which gates this on NODE_ENV. This used
        // to be hardcoded `true`, which meant TypeORM would rewrite the schema
        // on every boot — including in production. Schema changes go through
        // migrations (npm run migration:generate / migration:run).
        synchronize: configService.get<boolean>('database.synchronize') === true,
        migrations: [join(__dirname, 'migrations', '*.{ts,js}')],
        logging: configService.get<string>('app.environment') === 'development',
      }),
      inject: [ConfigService],
    }),
    // Drives the booking hold-expiry job — without it, abandoned holds
    // keep decrementing available_rooms forever.
    ScheduleModule.forRoot(),
    // Rate Limiting (100 req/min default per IP)
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),
    // Core
    AuthModule,
    UsersModule,
    VerificationModule,
    // Platform Config (Global)
    PlatformSettingsModule,
    // Business Logic
    HotelsModule,
    RoomTypesModule,
    RoomTypeRatesModule,
    InventoryModule,
    AgentPreferencesModule,
    AgentRatePlansModule,
    BookingsModule,
    SearchModule,
    ReportsModule,
    // Platform Management
    AdminModule,
    NotificationsModule,
    EmailModule,
    ReviewsModule,
    // File Upload
    UploadModule,
    // Trust & Ratings
    AgentRatingsModule,
    // Transport marketplace
    TransportModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
