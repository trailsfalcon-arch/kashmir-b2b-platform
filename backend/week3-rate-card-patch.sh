#!/bin/bash

# ============================================================
# KASHMIR B2B PLATFORM — WEEK 3 PATCH: RATE CARDS
# Adds meal plan × occupancy pricing to room types
# Run AFTER week3-setup-v3.sh from inside backend/ folder
# ============================================================

echo ""
echo "============================================"
echo "  Week 3 Patch: Room Type Rate Cards"
echo "  Meal Plans × Occupancy Pricing"
echo "============================================"
echo ""

if [ ! -f "package.json" ]; then
    echo "❌ Run this from inside backend/ folder"
    exit 1
fi

# ══════════════════════════════════════════════
# STEP 1: NEW ENUMS
# ══════════════════════════════════════════════
echo "🔢 Adding new enums..."

cat > src/common/enums/meal-plan.enum.ts << 'EOF'
export enum MealPlan {
  EP = 'EP',   // European Plan — room only, no meals
  CP = 'CP',   // Continental Plan — breakfast included
  MAP = 'MAP', // Modified American Plan — breakfast + dinner
  AP = 'AP',   // American Plan — all meals (breakfast + lunch + dinner)
}
EOF

cat > src/common/enums/occupancy-type.enum.ts << 'EOF'
export enum OccupancyType {
  SINGLE = 'single',   // 1 adult
  DOUBLE = 'double',   // 2 adults
  TRIPLE = 'triple',   // 3 adults (extra bed / triple sharing)
  QUAD = 'quad',       // 4 adults (family / quad sharing)
}
EOF

# Update barrel
cat > src/common/enums/index.ts << 'EOF'
export { UserRole } from './user-role.enum';
export { BookingStatus } from './booking-status.enum';
export { PaymentStatus } from './payment-status.enum';
export { HotelStatus } from './hotel-status.enum';
export { MealPlan } from './meal-plan.enum';
export { OccupancyType } from './occupancy-type.enum';
export { VerificationStatus } from './verification-status.enum';
export { DocumentType } from './document-type.enum';
export { RateType } from './rate-type.enum';
EOF

echo "✅ Enums updated"

# ══════════════════════════════════════════════
# STEP 2: ROOM TYPE RATE CARD ENTITY
# ══════════════════════════════════════════════
echo ""
echo "💰 Creating Room Type Rate Card..."

mkdir -p src/room-type-rates/entities
mkdir -p src/room-type-rates/dto

cat > src/room-type-rates/entities/room-type-rate.entity.ts << 'EOF'
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
} from 'typeorm';
import { RoomType } from '../../room-types/entities/room-type.entity';
import { MealPlan } from '../../common/enums';

// One row per room type per meal plan
// Example: Deluxe Room × CP = one row with single/double/triple/quad rates
@Entity('room_type_rates')
@Unique(['room_type_id', 'meal_plan'])
export class RoomTypeRate {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  room_type_id: string;

  @ManyToOne(() => RoomType, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'room_type_id' })
  room_type: RoomType;

  @Column({ type: 'enum', enum: MealPlan })
  meal_plan: MealPlan;

  // ── Occupancy rates (per room per night) ──

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  single_rate: number; // 1 adult in room

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  double_rate: number; // 2 adults in room (most common)

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  triple_rate: number | null; // 3 adults (extra bed or triple sharing)

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  quad_rate: number | null; // 4 adults (quad sharing / family)

  // ── Additional charges ──

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  extra_bed_charge: number; // per night

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  child_with_bed_rate: number; // child (5-12 yrs) with extra bed, per night

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  child_no_bed_rate: number; // child (5-12 yrs) without bed, per night

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  infant_rate: number; // infant (0-5 yrs), usually 0

  // ── Availability flags ──

  @Column({ type: 'boolean', default: true })
  single_available: boolean;

  @Column({ type: 'boolean', default: true })
  double_available: boolean;

  @Column({ type: 'boolean', default: false })
  triple_available: boolean;

  @Column({ type: 'boolean', default: false })
  quad_available: boolean;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
EOF

echo "✅ Room type rate entity created"

# ══════════════════════════════════════════════
# STEP 3: RATE CARD DTOs
# ══════════════════════════════════════════════

cat > src/room-type-rates/dto/create-rate-card.dto.ts << 'EOF'
import {
  IsUUID,
  IsNotEmpty,
  IsEnum,
  IsNumber,
  IsOptional,
  IsBoolean,
  Min,
} from 'class-validator';
import { MealPlan } from '../../common/enums';

export class CreateRateCardDto {
  @IsUUID()
  @IsNotEmpty()
  room_type_id: string;

  @IsEnum(MealPlan)
  @IsNotEmpty()
  meal_plan: MealPlan;

  // Occupancy rates
  @IsNumber()
  @Min(0)
  single_rate: number;

  @IsNumber()
  @Min(0)
  double_rate: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  triple_rate?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  quad_rate?: number;

  // Additional charges
  @IsNumber()
  @Min(0)
  @IsOptional()
  extra_bed_charge?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  child_with_bed_rate?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  child_no_bed_rate?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  infant_rate?: number;

  // Availability flags
  @IsBoolean()
  @IsOptional()
  single_available?: boolean;

  @IsBoolean()
  @IsOptional()
  double_available?: boolean;

  @IsBoolean()
  @IsOptional()
  triple_available?: boolean;

  @IsBoolean()
  @IsOptional()
  quad_available?: boolean;
}
EOF

cat > src/room-type-rates/dto/update-rate-card.dto.ts << 'EOF'
import {
  IsNumber,
  IsOptional,
  IsBoolean,
  Min,
} from 'class-validator';

export class UpdateRateCardDto {
  @IsNumber()
  @Min(0)
  @IsOptional()
  single_rate?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  double_rate?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  triple_rate?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  quad_rate?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  extra_bed_charge?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  child_with_bed_rate?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  child_no_bed_rate?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  infant_rate?: number;

  @IsBoolean()
  @IsOptional()
  single_available?: boolean;

  @IsBoolean()
  @IsOptional()
  double_available?: boolean;

  @IsBoolean()
  @IsOptional()
  triple_available?: boolean;

  @IsBoolean()
  @IsOptional()
  quad_available?: boolean;

  @IsBoolean()
  @IsOptional()
  is_active?: boolean;
}
EOF

cat > src/room-type-rates/dto/bulk-create-rates.dto.ts << 'EOF'
import { IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { CreateRateCardDto } from './create-rate-card.dto';

export class BulkCreateRatesDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateRateCardDto)
  rates: CreateRateCardDto[];
}
EOF

cat > src/room-type-rates/dto/index.ts << 'EOF'
export { CreateRateCardDto } from './create-rate-card.dto';
export { UpdateRateCardDto } from './update-rate-card.dto';
export { BulkCreateRatesDto } from './bulk-create-rates.dto';
EOF

echo "✅ Rate card DTOs created"

# ══════════════════════════════════════════════
# STEP 4: RATE CARD SERVICE
# ══════════════════════════════════════════════
echo ""
echo "🔧 Creating Rate Card service..."

cat > src/room-type-rates/room-type-rates.service.ts << 'EOF'
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RoomTypeRate } from './entities/room-type-rate.entity';
import { RoomType } from '../room-types/entities/room-type.entity';
import { HotelsService } from '../hotels/hotels.service';
import { CreateRateCardDto, UpdateRateCardDto } from './dto';
import { MealPlan, OccupancyType } from '../common/enums';

@Injectable()
export class RoomTypeRatesService {
  constructor(
    @InjectRepository(RoomTypeRate)
    private readonly rateRepo: Repository<RoomTypeRate>,
    @InjectRepository(RoomType)
    private readonly roomTypeRepo: Repository<RoomType>,
    private readonly hotelsService: HotelsService,
  ) {}

  // ── Hotel creates rate card entry ──
  async create(hotelUserId: string, dto: CreateRateCardDto): Promise<RoomTypeRate> {
    // Verify this room type belongs to the hotel
    const roomType = await this.roomTypeRepo.findOne({
      where: { id: dto.room_type_id },
      relations: ['hotel'],
    });

    if (!roomType) throw new NotFoundException('Room type not found');
    if (roomType.hotel.user_id !== hotelUserId) {
      throw new ForbiddenException('This room type does not belong to your hotel');
    }

    // Check for duplicate
    const existing = await this.rateRepo.findOne({
      where: { room_type_id: dto.room_type_id, meal_plan: dto.meal_plan },
    });

    if (existing) {
      throw new ConflictException(
        `Rate card for ${dto.meal_plan} already exists for this room type. Use PATCH to update.`,
      );
    }

    const rate = this.rateRepo.create({
      room_type_id: dto.room_type_id,
      meal_plan: dto.meal_plan,
      single_rate: dto.single_rate,
      double_rate: dto.double_rate,
      triple_rate: dto.triple_rate || null,
      quad_rate: dto.quad_rate || null,
      extra_bed_charge: dto.extra_bed_charge || 0,
      child_with_bed_rate: dto.child_with_bed_rate || 0,
      child_no_bed_rate: dto.child_no_bed_rate || 0,
      infant_rate: dto.infant_rate || 0,
      single_available: dto.single_available ?? true,
      double_available: dto.double_available ?? true,
      triple_available: dto.triple_available ?? false,
      quad_available: dto.quad_available ?? false,
    });

    return this.rateRepo.save(rate);
  }

  // ── Bulk create (hotel sets all meal plans at once) ──
  async bulkCreate(hotelUserId: string, dtos: CreateRateCardDto[]): Promise<RoomTypeRate[]> {
    const results: RoomTypeRate[] = [];
    for (const dto of dtos) {
      try {
        const rate = await this.create(hotelUserId, dto);
        results.push(rate);
      } catch (error) {
        if (error instanceof ConflictException) {
          // Skip duplicates in bulk, update instead
          const existing = await this.rateRepo.findOne({
            where: { room_type_id: dto.room_type_id, meal_plan: dto.meal_plan },
          });
          if (existing) {
            Object.assign(existing, {
              single_rate: dto.single_rate,
              double_rate: dto.double_rate,
              triple_rate: dto.triple_rate || null,
              quad_rate: dto.quad_rate || null,
              extra_bed_charge: dto.extra_bed_charge || 0,
              child_with_bed_rate: dto.child_with_bed_rate || 0,
              child_no_bed_rate: dto.child_no_bed_rate || 0,
              infant_rate: dto.infant_rate || 0,
            });
            results.push(await this.rateRepo.save(existing));
          }
        } else {
          throw error;
        }
      }
    }
    return results;
  }

  // ── Get all rate cards for a room type ──
  async getRatesForRoomType(roomTypeId: string): Promise<RoomTypeRate[]> {
    return this.rateRepo.find({
      where: { room_type_id: roomTypeId, is_active: true },
      order: { meal_plan: 'ASC' },
    });
  }

  // ── Get all rate cards for hotel's room types ──
  async getHotelRateCards(hotelUserId: string): Promise<RoomTypeRate[]> {
    const hotel = await this.hotelsService.findByUserId(hotelUserId);
    return this.rateRepo
      .createQueryBuilder('rate')
      .leftJoinAndSelect('rate.room_type', 'rt')
      .where('rt.hotel_id = :hotelId', { hotelId: hotel.id })
      .orderBy('rt.name', 'ASC')
      .addOrderBy('rate.meal_plan', 'ASC')
      .getMany();
  }

  // ── Update a rate card ──
  async update(hotelUserId: string, rateId: string, dto: UpdateRateCardDto): Promise<RoomTypeRate> {
    const rate = await this.rateRepo.findOne({
      where: { id: rateId },
      relations: ['room_type', 'room_type.hotel'],
    });

    if (!rate) throw new NotFoundException('Rate card not found');
    if (rate.room_type.hotel.user_id !== hotelUserId) {
      throw new ForbiddenException('Not your hotel');
    }

    if (dto.single_rate !== undefined) rate.single_rate = dto.single_rate;
    if (dto.double_rate !== undefined) rate.double_rate = dto.double_rate;
    if (dto.triple_rate !== undefined) rate.triple_rate = dto.triple_rate;
    if (dto.quad_rate !== undefined) rate.quad_rate = dto.quad_rate;
    if (dto.extra_bed_charge !== undefined) rate.extra_bed_charge = dto.extra_bed_charge;
    if (dto.child_with_bed_rate !== undefined) rate.child_with_bed_rate = dto.child_with_bed_rate;
    if (dto.child_no_bed_rate !== undefined) rate.child_no_bed_rate = dto.child_no_bed_rate;
    if (dto.infant_rate !== undefined) rate.infant_rate = dto.infant_rate;
    if (dto.single_available !== undefined) rate.single_available = dto.single_available;
    if (dto.double_available !== undefined) rate.double_available = dto.double_available;
    if (dto.triple_available !== undefined) rate.triple_available = dto.triple_available;
    if (dto.quad_available !== undefined) rate.quad_available = dto.quad_available;
    if (dto.is_active !== undefined) rate.is_active = dto.is_active;

    return this.rateRepo.save(rate);
  }

  // ── Delete a rate card ──
  async remove(hotelUserId: string, rateId: string): Promise<{ message: string }> {
    const rate = await this.rateRepo.findOne({
      where: { id: rateId },
      relations: ['room_type', 'room_type.hotel'],
    });

    if (!rate) throw new NotFoundException('Rate card not found');
    if (rate.room_type.hotel.user_id !== hotelUserId) {
      throw new ForbiddenException('Not your hotel');
    }

    await this.rateRepo.remove(rate);
    return { message: 'Rate card deleted' };
  }

  // ═══════════════════════════════════════════
  // CORE: Get the rate for a specific combination
  // Used by booking engine
  // ═══════════════════════════════════════════
  async getRate(
    roomTypeId: string,
    mealPlan: MealPlan,
    occupancy: OccupancyType,
  ): Promise<{
    base_rate: number;
    extra_bed_charge: number;
    child_with_bed_rate: number;
    child_no_bed_rate: number;
    infant_rate: number;
    rate_card_id: string;
  }> {
    const rateCard = await this.rateRepo.findOne({
      where: { room_type_id: roomTypeId, meal_plan: mealPlan, is_active: true },
    });

    if (!rateCard) {
      throw new BadRequestException(
        `No rate card found for meal plan ${mealPlan} on this room type`,
      );
    }

    let baseRate: number;

    switch (occupancy) {
      case OccupancyType.SINGLE:
        if (!rateCard.single_available) throw new BadRequestException('Single occupancy not available');
        baseRate = Number(rateCard.single_rate);
        break;
      case OccupancyType.DOUBLE:
        if (!rateCard.double_available) throw new BadRequestException('Double occupancy not available');
        baseRate = Number(rateCard.double_rate);
        break;
      case OccupancyType.TRIPLE:
        if (!rateCard.triple_available || !rateCard.triple_rate) {
          throw new BadRequestException('Triple occupancy not available');
        }
        baseRate = Number(rateCard.triple_rate);
        break;
      case OccupancyType.QUAD:
        if (!rateCard.quad_available || !rateCard.quad_rate) {
          throw new BadRequestException('Quad occupancy not available');
        }
        baseRate = Number(rateCard.quad_rate);
        break;
      default:
        throw new BadRequestException(`Invalid occupancy type: ${occupancy}`);
    }

    return {
      base_rate: baseRate,
      extra_bed_charge: Number(rateCard.extra_bed_charge),
      child_with_bed_rate: Number(rateCard.child_with_bed_rate),
      child_no_bed_rate: Number(rateCard.child_no_bed_rate),
      infant_rate: Number(rateCard.infant_rate),
      rate_card_id: rateCard.id,
    };
  }
}
EOF

echo "✅ Rate card service created"

# ══════════════════════════════════════════════
# STEP 5: RATE CARD CONTROLLER
# ══════════════════════════════════════════════

cat > src/room-type-rates/room-type-rates.controller.ts << 'EOF'
import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { RoomTypeRatesService } from './room-type-rates.service';
import { CreateRateCardDto, UpdateRateCardDto, BulkCreateRatesDto } from './dto';
import { JwtAuthGuard, RolesGuard, VerifiedGuard } from '../common/guards';
import { Roles, CurrentUser } from '../common/decorators';
import { UserRole } from '../common/enums';

@Controller('room-type-rates')
export class RoomTypeRatesController {
  constructor(private readonly rateService: RoomTypeRatesService) {}

  // Hotel: Create single rate card entry
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.HOTEL)
  create(@CurrentUser() user: any, @Body() dto: CreateRateCardDto) {
    return this.rateService.create(user.id, dto);
  }

  // Hotel: Bulk create/update rate cards (all meal plans at once)
  @Post('bulk')
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.HOTEL)
  bulkCreate(@CurrentUser() user: any, @Body() dto: BulkCreateRatesDto) {
    return this.rateService.bulkCreate(user.id, dto.rates);
  }

  // Hotel: Get all my rate cards
  @Get('my-rates')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.HOTEL)
  getMyRateCards(@CurrentUser() user: any) {
    return this.rateService.getHotelRateCards(user.id);
  }

  // Anyone authenticated: Get rates for a room type (public for search)
  @Get('room-type/:roomTypeId')
  @UseGuards(JwtAuthGuard)
  getRatesForRoomType(@Param('roomTypeId', ParseUUIDPipe) roomTypeId: string) {
    return this.rateService.getRatesForRoomType(roomTypeId);
  }

  // Hotel: Update a rate card
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.HOTEL)
  update(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRateCardDto,
  ) {
    return this.rateService.update(user.id, id, dto);
  }

  // Hotel: Delete a rate card
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.HOTEL)
  remove(@CurrentUser() user: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.rateService.remove(user.id, id);
  }
}
EOF

cat > src/room-type-rates/room-type-rates.module.ts << 'EOF'
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RoomTypeRatesController } from './room-type-rates.controller';
import { RoomTypeRatesService } from './room-type-rates.service';
import { RoomTypeRate } from './entities/room-type-rate.entity';
import { RoomType } from '../room-types/entities/room-type.entity';
import { HotelsModule } from '../hotels/hotels.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([RoomTypeRate, RoomType]),
    HotelsModule,
  ],
  controllers: [RoomTypeRatesController],
  providers: [RoomTypeRatesService],
  exports: [RoomTypeRatesService],
})
export class RoomTypeRatesModule {}
EOF

echo "✅ Rate card module created"

# ══════════════════════════════════════════════
# STEP 6: UPDATE BOOKING ENTITY (Add meal plan + occupancy)
# ══════════════════════════════════════════════
echo ""
echo "📋 Updating Booking entity with meal plan & occupancy..."

cat > src/bookings/entities/booking.entity.ts << 'EOF'
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Hotel } from '../../hotels/entities/hotel.entity';
import { RoomType } from '../../room-types/entities/room-type.entity';
import { BookingStatus, PaymentStatus, MealPlan, OccupancyType } from '../../common/enums';

@Entity('bookings')
export class Booking {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 20, unique: true })
  booking_ref: string;

  // ── Relationships ──
  @Column({ type: 'uuid' })
  agent_id: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'agent_id' })
  agent: User;

  @Column({ type: 'uuid' })
  hotel_id: string;

  @ManyToOne(() => Hotel)
  @JoinColumn({ name: 'hotel_id' })
  hotel: Hotel;

  @Column({ type: 'uuid' })
  room_type_id: string;

  @ManyToOne(() => RoomType)
  @JoinColumn({ name: 'room_type_id' })
  room_type: RoomType;

  // ── What was booked ──
  @Column({ type: 'enum', enum: MealPlan })
  meal_plan: MealPlan;

  @Column({ type: 'enum', enum: OccupancyType })
  occupancy_type: OccupancyType;

  @Column({ type: 'date' })
  check_in: string;

  @Column({ type: 'date' })
  check_out: string;

  @Column({ type: 'smallint' })
  nights: number;

  @Column({ type: 'smallint' })
  rooms: number;

  @Column({ type: 'smallint', default: 2 })
  adults_per_room: number;

  @Column({ type: 'smallint', default: 0 })
  children_with_bed: number; // per room

  @Column({ type: 'smallint', default: 0 })
  children_no_bed: number; // per room

  @Column({ type: 'smallint', default: 0 })
  infants: number; // per room

  @Column({ type: 'smallint', default: 0 })
  extra_beds: number; // per room

  // ── Guest info ──
  @Column({ type: 'varchar', length: 150 })
  guest_name: string;

  @Column({ type: 'varchar', length: 20 })
  guest_phone: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  guest_email: string;

  @Column({ type: 'text', nullable: true })
  special_requests: string;

  // ═══════════════════════════════════════
  // 3-LAYER PRICING
  // ═══════════════════════════════════════

  // Per-room-per-night base rate from rate card
  @Column({ type: 'decimal', precision: 12, scale: 2 })
  rate_per_room_night: number;

  // Layer 1: Standard total (room rate + extras) × rooms × nights
  @Column({ type: 'decimal', precision: 12, scale: 2 })
  standard_total: number;

  // Layer 2: Agent rate total (after rate plan discount)
  @Column({ type: 'decimal', precision: 12, scale: 2 })
  agent_rate_total: number;

  @Column({ type: 'boolean', default: false })
  has_special_rate: boolean;

  @Column({ type: 'uuid', nullable: true })
  rate_plan_id: string | null;

  // Layer 3: Final rate (after hotel spot discount)
  @Column({ type: 'decimal', precision: 12, scale: 2 })
  final_total: number;

  @Column({ type: 'boolean', default: false })
  has_spot_discount: boolean;

  @Column({ type: 'text', nullable: true })
  spot_discount_reason: string | null;

  // Extra charges breakdown
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  extra_bed_total: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  child_charges_total: number;

  // Hotel payout
  @Column({ type: 'decimal', precision: 12, scale: 2 })
  hotel_payout: number;

  // Per-night breakdown (JSONB)
  @Column({ type: 'jsonb', nullable: true })
  price_breakdown: any;

  // V2 Escrow fields (dormant)
  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  platform_fee: number;

  @Column({ type: 'varchar', length: 20, default: 'direct' })
  settlement_type: string;

  @Column({ type: 'uuid', nullable: true })
  escrow_transaction_id: string | null;

  // ── Status ──
  @Column({ type: 'enum', enum: BookingStatus, default: BookingStatus.HELD })
  status: BookingStatus;

  @Column({ type: 'enum', enum: PaymentStatus, default: PaymentStatus.NOT_REQUIRED })
  payment_status: PaymentStatus;

  // ── Hold system ──
  @Column({ type: 'timestamptz', nullable: true })
  hold_expires_at: Date;

  // ── Timestamps ──
  @Column({ type: 'timestamptz', nullable: true })
  confirmed_at: Date;

  @Column({ type: 'timestamptz', nullable: true })
  cancelled_at: Date;

  @Column({ type: 'text', nullable: true })
  cancellation_reason: string;

  @Column({ type: 'text', nullable: true })
  hotel_notes: string;

  @Column({ type: 'timestamptz', nullable: true })
  checked_in_at: Date;

  @Column({ type: 'timestamptz', nullable: true })
  checked_out_at: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
EOF

echo "✅ Booking entity updated with meal plan & occupancy"

# ══════════════════════════════════════════════
# STEP 7: UPDATE BOOKING DTO
# ══════════════════════════════════════════════

cat > src/bookings/dto/create-booking.dto.ts << 'EOF'
import {
  IsUUID,
  IsNotEmpty,
  IsDateString,
  IsNumber,
  IsString,
  IsOptional,
  IsEmail,
  IsEnum,
  Min,
  MaxLength,
} from 'class-validator';
import { MealPlan, OccupancyType } from '../../common/enums';

export class CreateBookingDto {
  @IsUUID()
  @IsNotEmpty()
  room_type_id: string;

  @IsEnum(MealPlan)
  @IsNotEmpty()
  meal_plan: MealPlan;

  @IsEnum(OccupancyType)
  @IsNotEmpty()
  occupancy_type: OccupancyType;

  @IsDateString()
  @IsNotEmpty()
  check_in: string;

  @IsDateString()
  @IsNotEmpty()
  check_out: string;

  @IsNumber()
  @Min(1)
  rooms: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  children_with_bed?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  children_no_bed?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  infants?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  extra_beds?: number;

  // Guest details
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  guest_name: string;

  @IsString()
  @IsNotEmpty()
  guest_phone: string;

  @IsEmail()
  @IsOptional()
  guest_email?: string;

  @IsString()
  @IsOptional()
  special_requests?: string;
}
EOF

echo "✅ Booking DTO updated"

# ══════════════════════════════════════════════
# STEP 8: UPDATE BOOKING SERVICE (Rate Card Integration)
# ══════════════════════════════════════════════
echo ""
echo "🔧 Updating Booking service with rate card pricing..."

cat > src/bookings/bookings.service.ts << 'EOF'
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, LessThan } from 'typeorm';
import { Booking } from './entities/booking.entity';
import { Inventory } from '../inventory/entities/inventory.entity';
import { RoomType } from '../room-types/entities/room-type.entity';
import { Hotel } from '../hotels/entities/hotel.entity';
import { BookingStatus, PaymentStatus, OccupancyType } from '../common/enums';
import { PlatformSettingsService } from '../platform-settings/platform-settings.service';
import { AgentRatePlansService } from '../agent-rate-plans/agent-rate-plans.service';
import { RoomTypeRatesService } from '../room-type-rates/room-type-rates.service';
import { CreateBookingDto, HotelConfirmBookingDto, CancelBookingDto } from './dto';

@Injectable()
export class BookingsService {
  constructor(
    @InjectRepository(Booking)
    private readonly bookingRepo: Repository<Booking>,
    @InjectRepository(Inventory)
    private readonly inventoryRepo: Repository<Inventory>,
    @InjectRepository(RoomType)
    private readonly roomTypeRepo: Repository<RoomType>,
    @InjectRepository(Hotel)
    private readonly hotelRepo: Repository<Hotel>,
    private readonly dataSource: DataSource,
    private readonly settingsService: PlatformSettingsService,
    private readonly ratePlanService: AgentRatePlansService,
    private readonly rateCardService: RoomTypeRatesService,
  ) {}

  private async generateBookingRef(): Promise<string> {
    const prefix = (await this.settingsService.get('booking_prefix')) || 'KBB';
    const year = new Date().getFullYear();

    const lastBooking = await this.bookingRepo
      .createQueryBuilder('b')
      .where("b.booking_ref LIKE :prefix", { prefix: `${prefix}-${year}-%` })
      .orderBy('b.created_at', 'DESC')
      .getOne();

    let nextNum = 1;
    if (lastBooking) {
      const parts = lastBooking.booking_ref.split('-');
      nextNum = parseInt(parts[2], 10) + 1;
    }

    return `${prefix}-${year}-${String(nextNum).padStart(5, '0')}`;
  }

  // Map occupancy type to adults count
  private getAdultsForOccupancy(occupancy: OccupancyType): number {
    switch (occupancy) {
      case OccupancyType.SINGLE: return 1;
      case OccupancyType.DOUBLE: return 2;
      case OccupancyType.TRIPLE: return 3;
      case OccupancyType.QUAD: return 4;
      default: return 2;
    }
  }

  // ═══════════════════════════════════════
  // HOLD & CREATE BOOKING
  // Full rate card + 3-layer pricing
  // ═══════════════════════════════════════
  async holdAndCreateBooking(
    agentId: string,
    dto: CreateBookingDto,
  ): Promise<Booking> {
    const bookingConfig = await this.settingsService.getBookingConfig();
    const escrowEnabled = await this.settingsService.isEscrowEnabled();

    // Check hold limit
    const activeHolds = await this.bookingRepo.count({
      where: { agent_id: agentId, status: BookingStatus.HELD },
    });
    if (activeHolds >= bookingConfig.max_hold_per_agent) {
      throw new BadRequestException(
        `You have ${activeHolds} active holds. Maximum is ${bookingConfig.max_hold_per_agent}.`,
      );
    }

    // Validate dates
    const checkIn = new Date(dto.check_in);
    const checkOut = new Date(dto.check_out);
    const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
    if (nights <= 0) throw new BadRequestException('Check-out must be after check-in');

    const today = new Date(new Date().toDateString());
    if (checkIn < today) throw new BadRequestException('Cannot book past dates');

    // Get room type and hotel
    const roomType = await this.roomTypeRepo.findOne({
      where: { id: dto.room_type_id },
      relations: ['hotel'],
    });
    if (!roomType) throw new NotFoundException('Room type not found');
    const hotel = roomType.hotel;

    // Get rate card for the selected meal plan + occupancy
    const rateCardResult = await this.rateCardService.getRate(
      dto.room_type_id,
      dto.meal_plan,
      dto.occupancy_type,
    );

    const baseRatePerRoomNight = rateCardResult.base_rate;

    // Calculate per-room extra charges per night
    const extraBeds = dto.extra_beds || 0;
    const childrenWithBed = dto.children_with_bed || 0;
    const childrenNoBed = dto.children_no_bed || 0;
    const infants = dto.infants || 0;

    const extraChargesPerRoomNight =
      (extraBeds * rateCardResult.extra_bed_charge) +
      (childrenWithBed * rateCardResult.child_with_bed_rate) +
      (childrenNoBed * rateCardResult.child_no_bed_rate) +
      (infants * rateCardResult.infant_rate);

    const totalPerRoomNight = baseRatePerRoomNight + extraChargesPerRoomNight;

    // ── TRANSACTIONAL INVENTORY LOCK ──
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const dates: string[] = [];
      const current = new Date(checkIn);
      while (current < checkOut) {
        dates.push(current.toISOString().split('T')[0]);
        current.setDate(current.getDate() + 1);
      }

      const inventoryRows: Inventory[] = [];

      for (const dateStr of dates) {
        const inv = await queryRunner.manager
          .createQueryBuilder(Inventory, 'inv')
          .setLock('pessimistic_write')
          .where('inv.room_type_id = :rtId', { rtId: dto.room_type_id })
          .andWhere('inv.date = :date', { date: dateStr })
          .andWhere('inv.is_closed = false')
          .getOne();

        if (!inv) throw new BadRequestException(`No inventory for ${dateStr}`);
        if (inv.available_rooms < dto.rooms) {
          throw new ConflictException(
            `Only ${inv.available_rooms} rooms on ${dateStr}, need ${dto.rooms}`,
          );
        }
        inventoryRows.push(inv);
      }

      // Deduct inventory
      for (const inv of inventoryRows) {
        inv.available_rooms -= dto.rooms;
        await queryRunner.manager.save(inv);
      }

      // ═══ 3-LAYER PRICING ═══
      let standardTotal = 0;
      let agentRateTotal = 0;
      let hasSpecialRate = false;
      let ratePlanId: string | null = null;
      let extraBedTotal = 0;
      let childChargesTotal = 0;
      const priceBreakdown: any[] = [];

      for (const inv of inventoryRows) {
        // Standard rate: use rate card base + inventory date override if applicable
        // The inventory price_override adjusts the room rate for seasonal pricing
        const dateOverrideMultiplier = inv.price_override
          ? Number(inv.price_override) / Number(roomType.base_price)
          : 1;

        const standardRoomRate = Math.round(baseRatePerRoomNight * dateOverrideMultiplier * 100) / 100;

        // Layer 2: Agent rate plan applied on room rate
        const agentRateResult = await this.ratePlanService.getAgentRate(
          agentId,
          hotel.id,
          dto.room_type_id,
          standardRoomRate,
          inv.date,
        );

        if (agentRateResult.has_special_rate) {
          hasSpecialRate = true;
          ratePlanId = agentRateResult.rate_plan_id;
        }

        const agentRoomRate = agentRateResult.rate;

        // Extra charges per room per night (not discounted by rate plan)
        const nightExtraCharges = extraChargesPerRoomNight * dto.rooms;

        const standardNightTotal = (standardRoomRate * dto.rooms) + nightExtraCharges;
        const agentNightTotal = (agentRoomRate * dto.rooms) + nightExtraCharges;

        standardTotal += standardNightTotal;
        agentRateTotal += agentNightTotal;
        extraBedTotal += (extraBeds * rateCardResult.extra_bed_charge) * dto.rooms;
        childChargesTotal += (
          (childrenWithBed * rateCardResult.child_with_bed_rate) +
          (childrenNoBed * rateCardResult.child_no_bed_rate) +
          (infants * rateCardResult.infant_rate)
        ) * dto.rooms;

        priceBreakdown.push({
          date: inv.date,
          standard_room_rate: standardRoomRate,
          agent_room_rate: agentRoomRate,
          has_special_rate: agentRateResult.has_special_rate,
          extra_charges: extraChargesPerRoomNight,
          rooms: dto.rooms,
          standard_subtotal: standardNightTotal,
          agent_subtotal: agentNightTotal,
        });
      }

      const finalTotal = agentRateTotal;

      // V2 escrow
      let platformFee = 0;
      if (escrowEnabled) {
        const feePercent = (await this.settingsService.get('platform_fee_percent')) || 0;
        platformFee = Math.round(finalTotal * feePercent / 100 * 100) / 100;
      }

      const hotelPayout = finalTotal - platformFee;

      // Hold expiry
      const holdExpiresAt = new Date();
      holdExpiresAt.setMinutes(holdExpiresAt.getMinutes() + bookingConfig.hold_duration_minutes);

      const bookingRef = await this.generateBookingRef();

      const booking = queryRunner.manager.create(Booking, {
        booking_ref: bookingRef,
        agent_id: agentId,
        hotel_id: hotel.id,
        room_type_id: dto.room_type_id,
        meal_plan: dto.meal_plan,
        occupancy_type: dto.occupancy_type,
        check_in: dto.check_in,
        check_out: dto.check_out,
        nights,
        rooms: dto.rooms,
        adults_per_room: this.getAdultsForOccupancy(dto.occupancy_type),
        children_with_bed: childrenWithBed,
        children_no_bed: childrenNoBed,
        infants,
        extra_beds: extraBeds,
        guest_name: dto.guest_name,
        guest_phone: dto.guest_phone,
        guest_email: dto.guest_email,
        special_requests: dto.special_requests,
        // Pricing
        rate_per_room_night: baseRatePerRoomNight,
        standard_total: standardTotal,
        agent_rate_total: agentRateTotal,
        has_special_rate: hasSpecialRate,
        rate_plan_id: ratePlanId,
        final_total: finalTotal,
        has_spot_discount: false,
        spot_discount_reason: null,
        extra_bed_total: extraBedTotal,
        child_charges_total: childChargesTotal,
        hotel_payout: hotelPayout,
        price_breakdown: priceBreakdown,
        platform_fee: platformFee,
        settlement_type: escrowEnabled ? 'escrow' : 'direct',
        escrow_transaction_id: null,
        status: BookingStatus.HELD,
        payment_status: escrowEnabled ? PaymentStatus.UNPAID : PaymentStatus.NOT_REQUIRED,
        hold_expires_at: holdExpiresAt,
      });

      const savedBooking = await queryRunner.manager.save(booking);
      await queryRunner.commitTransaction();
      return savedBooking;

    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  // ── Agent confirms (held → pending) ──
  async confirmByAgent(bookingId: string, agentId: string): Promise<Booking> {
    const booking = await this.bookingRepo.findOne({
      where: { id: bookingId, agent_id: agentId },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.status !== BookingStatus.HELD) {
      throw new BadRequestException(`Cannot confirm with status: ${booking.status}`);
    }
    if (booking.hold_expires_at && new Date() > booking.hold_expires_at) {
      throw new BadRequestException('Hold expired. Create a new booking.');
    }

    const autoConfirm = await this.settingsService.get('auto_confirm_booking');
    booking.status = autoConfirm ? BookingStatus.CONFIRMED : BookingStatus.PENDING;
    booking.hold_expires_at = null as any;
    if (autoConfirm) booking.confirmed_at = new Date();

    return this.bookingRepo.save(booking);
  }

  // ── Hotel confirms with optional spot discount ──
  async confirmByHotel(
    bookingId: string,
    hotelUserId: string,
    dto: HotelConfirmBookingDto,
  ): Promise<Booking> {
    const booking = await this.bookingRepo.findOne({
      where: { id: bookingId },
      relations: ['hotel'],
    });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.hotel.user_id !== hotelUserId) throw new ForbiddenException('Not your hotel');
    if (booking.status !== BookingStatus.PENDING) {
      throw new BadRequestException(`Cannot confirm with status: ${booking.status}`);
    }

    // Spot discount (Layer 3)
    if (dto.adjusted_rate_per_night !== undefined && dto.adjusted_rate_per_night > 0) {
      const newRoomTotal = dto.adjusted_rate_per_night * booking.rooms * booking.nights;
      const newTotal = newRoomTotal + Number(booking.extra_bed_total) + Number(booking.child_charges_total);

      if (newTotal > booking.agent_rate_total) {
        throw new BadRequestException('Adjusted rate cannot exceed agent rate');
      }

      booking.final_total = newTotal;
      booking.has_spot_discount = true;
      booking.spot_discount_reason = dto.discount_reason || 'Hotel spot discount';
      booking.hotel_payout = newTotal - Number(booking.platform_fee);

      if (booking.price_breakdown && Array.isArray(booking.price_breakdown)) {
        booking.price_breakdown = booking.price_breakdown.map((night: any) => ({
          ...night,
          final_room_rate: dto.adjusted_rate_per_night,
          final_subtotal: ((dto.adjusted_rate_per_night as number) * booking.rooms) + (night.extra_charges * booking.rooms),
        }));
      }
    }

    booking.status = BookingStatus.CONFIRMED;
    booking.confirmed_at = new Date();
    booking.hotel_notes = dto.hotel_notes || (null as any);

    return this.bookingRepo.save(booking);
  }

  // ── Cancel booking ──
  async cancelBooking(
    bookingId: string, userId: string, userRole: string, dto: CancelBookingDto,
  ): Promise<Booking> {
    const booking = await this.bookingRepo.findOne({
      where: { id: bookingId }, relations: ['hotel'],
    });
    if (!booking) throw new NotFoundException('Booking not found');
    if (userRole === 'agent' && booking.agent_id !== userId) throw new ForbiddenException('Not your booking');
    if (userRole === 'hotel' && booking.hotel.user_id !== userId) throw new ForbiddenException('Not your hotel');
    if ([BookingStatus.CANCELLED, BookingStatus.COMPLETED, BookingStatus.EXPIRED].includes(booking.status)) {
      throw new BadRequestException(`Cannot cancel with status: ${booking.status}`);
    }

    await this.releaseInventory(booking.room_type_id, booking.check_in, booking.check_out, booking.rooms);
    booking.status = BookingStatus.CANCELLED;
    booking.cancelled_at = new Date();
    booking.cancellation_reason = dto.reason;
    return this.bookingRepo.save(booking);
  }

  async releaseHold(bookingId: string, agentId: string): Promise<{ message: string }> {
    const booking = await this.bookingRepo.findOne({
      where: { id: bookingId, agent_id: agentId, status: BookingStatus.HELD },
    });
    if (!booking) throw new NotFoundException('Active hold not found');
    await this.releaseInventory(booking.room_type_id, booking.check_in, booking.check_out, booking.rooms);
    booking.status = BookingStatus.EXPIRED;
    await this.bookingRepo.save(booking);
    return { message: `Hold released for ${booking.booking_ref}` };
  }

  async markCheckIn(bookingId: string, hotelUserId: string): Promise<Booking> {
    const booking = await this.bookingRepo.findOne({ where: { id: bookingId }, relations: ['hotel'] });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.hotel.user_id !== hotelUserId) throw new ForbiddenException('Not your hotel');
    if (booking.status !== BookingStatus.CONFIRMED) throw new BadRequestException('Must be confirmed first');
    booking.checked_in_at = new Date();
    return this.bookingRepo.save(booking);
  }

  async markCheckOut(bookingId: string, hotelUserId: string): Promise<Booking> {
    const booking = await this.bookingRepo.findOne({ where: { id: bookingId }, relations: ['hotel'] });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.hotel.user_id !== hotelUserId) throw new ForbiddenException('Not your hotel');
    if (!booking.checked_in_at) throw new BadRequestException('Must check in first');
    booking.checked_out_at = new Date();
    booking.status = BookingStatus.COMPLETED;
    return this.bookingRepo.save(booking);
  }

  async expireHolds(): Promise<{ expired: number }> {
    const expired = await this.bookingRepo.find({
      where: { status: BookingStatus.HELD, hold_expires_at: LessThan(new Date()) },
    });
    for (const b of expired) {
      await this.releaseInventory(b.room_type_id, b.check_in, b.check_out, b.rooms);
      b.status = BookingStatus.EXPIRED;
      await this.bookingRepo.save(b);
    }
    return { expired: expired.length };
  }

  private async releaseInventory(roomTypeId: string, checkIn: string, checkOut: string, rooms: number): Promise<void> {
    const dates: string[] = [];
    const current = new Date(checkIn);
    const end = new Date(checkOut);
    while (current < end) {
      dates.push(current.toISOString().split('T')[0]);
      current.setDate(current.getDate() + 1);
    }
    for (const d of dates) {
      await this.inventoryRepo.createQueryBuilder().update(Inventory)
        .set({ available_rooms: () => `available_rooms + ${rooms}` })
        .where('room_type_id = :rtId', { rtId: roomTypeId })
        .andWhere('date = :date', { date: d }).execute();
    }
  }

  // ── Query methods ──
  async getAgentBookings(agentId: string, status?: string): Promise<Booking[]> {
    const q = this.bookingRepo.createQueryBuilder('b')
      .leftJoinAndSelect('b.hotel', 'hotel').leftJoinAndSelect('b.room_type', 'rt')
      .where('b.agent_id = :agentId', { agentId }).orderBy('b.created_at', 'DESC');
    if (status) q.andWhere('b.status = :status', { status });
    return q.getMany();
  }

  async getHotelBookings(hotelUserId: string, status?: string): Promise<Booking[]> {
    const q = this.bookingRepo.createQueryBuilder('b')
      .leftJoinAndSelect('b.hotel', 'hotel').leftJoinAndSelect('b.room_type', 'rt')
      .leftJoinAndSelect('b.agent', 'agent')
      .where('hotel.user_id = :uid', { uid: hotelUserId }).orderBy('b.created_at', 'DESC');
    if (status) q.andWhere('b.status = :status', { status });
    return q.getMany();
  }

  async getBookingById(id: string): Promise<Booking> {
    const b = await this.bookingRepo.findOne({ where: { id }, relations: ['hotel', 'room_type', 'agent'] });
    if (!b) throw new NotFoundException('Booking not found');
    return b;
  }

  async getBookingByRef(ref: string): Promise<Booking> {
    const b = await this.bookingRepo.findOne({ where: { booking_ref: ref }, relations: ['hotel', 'room_type', 'agent'] });
    if (!b) throw new NotFoundException('Booking not found');
    return b;
  }

  async getAllBookings(status?: string): Promise<Booking[]> {
    const q = this.bookingRepo.createQueryBuilder('b')
      .leftJoinAndSelect('b.hotel', 'hotel').leftJoinAndSelect('b.room_type', 'rt')
      .leftJoinAndSelect('b.agent', 'agent').orderBy('b.created_at', 'DESC');
    if (status) q.andWhere('b.status = :status', { status });
    return q.getMany();
  }
}
EOF

echo "✅ Booking service updated with rate card pricing"

# ══════════════════════════════════════════════
# STEP 9: UPDATE BOOKING MODULE
# ══════════════════════════════════════════════

cat > src/bookings/bookings.module.ts << 'EOF'
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';
import { Booking } from './entities/booking.entity';
import { Inventory } from '../inventory/entities/inventory.entity';
import { RoomType } from '../room-types/entities/room-type.entity';
import { Hotel } from '../hotels/entities/hotel.entity';
import { AgentRatePlansModule } from '../agent-rate-plans/agent-rate-plans.module';
import { RoomTypeRatesModule } from '../room-type-rates/room-type-rates.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Booking, Inventory, RoomType, Hotel]),
    AgentRatePlansModule,
    RoomTypeRatesModule,
  ],
  controllers: [BookingsController],
  providers: [BookingsService],
  exports: [BookingsService],
})
export class BookingsModule {}
EOF

# ══════════════════════════════════════════════
# STEP 10: UPDATE APP MODULE
# ══════════════════════════════════════════════
echo ""
echo "🔗 Updating app.module.ts..."

cat > src/app.module.ts << 'EOF'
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
import { RoomTypeRatesModule } from './room-type-rates/room-type-rates.module';
import { InventoryModule } from './inventory/inventory.module';
import { PlatformSettingsModule } from './platform-settings/platform-settings.module';
import { AgentPreferencesModule } from './agent-preferences/agent-preferences.module';
import { AgentRatePlansModule } from './agent-rate-plans/agent-rate-plans.module';
import { BookingsModule } from './bookings/bookings.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [databaseConfig, jwtConfig, appConfig],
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
        synchronize: true,
        logging: configService.get<string>('app.environment') === 'development',
      }),
      inject: [ConfigService],
    }),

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
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
EOF

echo "✅ App module updated"

# ══════════════════════════════════════════════
# DONE
# ══════════════════════════════════════════════
echo ""
echo "============================================"
echo "  ✅ RATE CARD PATCH COMPLETE"
echo "============================================"
echo ""
echo "NEW MODULE:"
echo "  💰 Room Type Rates (meal plan × occupancy pricing)"
echo ""
echo "UPDATED MODULES:"
echo "  📋 Bookings (meal plan, occupancy, child charges in every booking)"
echo "  🔧 Booking Service (rate card lookup integrated into pricing engine)"
echo ""
echo "NEW API ENDPOINTS:"
echo ""
echo "  ROOM TYPE RATE CARDS (Hotel):"
echo "    POST   /api/room-type-rates              (Create single rate card)"
echo "    POST   /api/room-type-rates/bulk          (Create all meal plans at once)"
echo "    GET    /api/room-type-rates/my-rates      (Hotel: view all my rate cards)"
echo "    GET    /api/room-type-rates/room-type/:id (View rates for a room type)"
echo "    PATCH  /api/room-type-rates/:id           (Update a rate card)"
echo "    DELETE /api/room-type-rates/:id           (Delete a rate card)"
echo ""
echo "RATE CARD STRUCTURE:"
echo "  Each room type × meal plan = one rate card row"
echo "  Example: Deluxe Room has 4 rows (EP, CP, MAP, AP)"
echo "  Each row contains: single, double, triple, quad rates"
echo "  Plus: extra bed, child with bed, child no bed, infant charges"
echo ""
echo "BOOKING NOW CAPTURES:"
echo "  meal_plan: EP | CP | MAP | AP"
echo "  occupancy_type: single | double | triple | quad"
echo "  children_with_bed, children_no_bed, infants, extra_beds"
echo ""
echo "PRICING ENGINE (5 LAYERS NOW):"
echo "  1. Rate card base (meal plan × occupancy)"
echo "  2. Inventory date override (seasonal multiplier)"
echo "  3. Agent rate plan (private discount)"
echo "  4. Extra charges (beds, children, infants)"
echo "  5. Hotel spot discount (at confirmation)"
echo ""
echo "============================================"
