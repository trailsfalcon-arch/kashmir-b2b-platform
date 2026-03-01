import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import databaseConfig from './config/database.config';
import jwtConfig from './config/jwt.config';
import appConfig from './config/app.config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { VerificationModule } from './verification/verification.module';
import { HotelsModule } from './hotels/hotels.module';
import { RoomTypesModule } from './room-types/room-types.module';
import { InventoryModule } from './inventory/inventory.module';

@Module({
  imports: [
    // ── Load environment variables ──
    ConfigModule.forRoot({
      isGlobal: true,
      load: [databaseConfig, jwtConfig, appConfig],
    }),

    // ── Database connection ──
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
        synchronize: true,
        logging: configService.get<string>('app.environment') === 'development',
      }),
      inject: [ConfigService],
    }),

    // ── Feature Modules ──
    AuthModule,
    UsersModule,
    VerificationModule,
    HotelsModule,
    RoomTypesModule,
    InventoryModule,
    // BookingsModule,      ← Week 3
    // TransactionsModule,  ← Week 3
    // AdminModule,         ← Week 4
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
