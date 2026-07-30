#!/bin/bash

# ============================================================
# KASHMIR B2B PLATFORM — WEEK 3 SETUP V3
# Booking Engine + Preferred Hotels + Agent Rate Plans
# + Spot Discounts + Clean B2B + Escrow-Ready
# Run from inside backend/ folder
# ============================================================

echo ""
echo "============================================"
echo "  Week 3 V3: Full B2B Booking Engine"
echo "  + Preferred Hotels + Rate Plans"
echo "============================================"
echo ""

if [ ! -f "package.json" ]; then
    echo "❌ Run this from inside backend/ folder"
    exit 1
fi

# ══════════════════════════════════════════════
# STEP 1: ENUMS (Updated)
# ══════════════════════════════════════════════
echo "🔢 Updating enums..."

cat > src/common/enums/booking-status.enum.ts << 'EOF'
export enum BookingStatus {
  HELD = 'held',
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  CANCELLED = 'cancelled',
  COMPLETED = 'completed',
  NO_SHOW = 'no_show',
  EXPIRED = 'expired',
}
EOF

cat > src/common/enums/payment-status.enum.ts << 'EOF'
export enum PaymentStatus {
  NOT_REQUIRED = 'not_required',
  UNPAID = 'unpaid',
  ESCROW_HELD = 'escrow_held',
  RELEASED = 'released',
  REFUNDED = 'refunded',
  DISPUTED = 'disputed',
}
EOF

cat > src/common/enums/rate-type.enum.ts << 'EOF'
export enum RateType {
  DISCOUNT_PERCENT = 'discount_percent',
  FLAT_RATE = 'flat_rate',
}
EOF

cat > src/common/enums/index.ts << 'EOF'
export { UserRole } from './user-role.enum';
export { BookingStatus } from './booking-status.enum';
export { PaymentStatus } from './payment-status.enum';
export { HotelStatus } from './hotel-status.enum';
export { MealPlan } from './meal-plan.enum';
export { VerificationStatus } from './verification-status.enum';
export { DocumentType } from './document-type.enum';
export { RateType } from './rate-type.enum';
EOF

echo "✅ Enums updated"

# ══════════════════════════════════════════════
# STEP 2: PLATFORM SETTINGS (Clean B2B + Escrow-Ready)
# ══════════════════════════════════════════════
echo ""
echo "⚙️  Creating Platform Settings module..."

mkdir -p src/platform-settings/entities
mkdir -p src/platform-settings/dto

cat > src/platform-settings/entities/platform-setting.entity.ts << 'EOF'
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('platform_settings')
export class PlatformSetting {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100, unique: true })
  key: string;

  @Column({ type: 'text' })
  value: string;

  @Column({ type: 'varchar', length: 50 })
  data_type: string;

  @Column({ type: 'varchar', length: 100 })
  category: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
EOF

cat > src/platform-settings/dto/update-setting.dto.ts << 'EOF'
import { IsString, IsNotEmpty } from 'class-validator';

export class UpdateSettingDto {
  @IsString()
  @IsNotEmpty()
  value: string;
}
EOF

cat > src/platform-settings/dto/index.ts << 'EOF'
export { UpdateSettingDto } from './update-setting.dto';
EOF

cat > src/platform-settings/platform-settings.service.ts << 'EOF'
import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PlatformSetting } from './entities/platform-setting.entity';

@Injectable()
export class PlatformSettingsService implements OnModuleInit {
  constructor(
    @InjectRepository(PlatformSetting)
    private readonly settingsRepo: Repository<PlatformSetting>,
  ) {}

  async onModuleInit() {
    const count = await this.settingsRepo.count();
    if (count === 0) {
      await this.seedDefaults();
    }
  }

  private async seedDefaults() {
    const defaults = [
      // V2 Escrow settings (dormant in V1)
      { key: 'escrow_enabled', value: 'false', data_type: 'boolean', category: 'pricing', description: 'Enable escrow payment system (V2)' },
      { key: 'platform_fee_percent', value: '0', data_type: 'number', category: 'pricing', description: 'Platform fee percentage when escrow enabled (V2)' },
      { key: 'platform_fee_flat', value: '0', data_type: 'number', category: 'pricing', description: 'Flat platform fee per booking in INR (V2)' },
      { key: 'escrow_release_on', value: 'checkout', data_type: 'string', category: 'pricing', description: 'When to release escrow funds (V2)' },
      { key: 'cancellation_fee_percent', value: '0', data_type: 'number', category: 'pricing', description: 'Cancellation fee percentage (V2)' },

      // Booking settings
      { key: 'hold_duration_minutes', value: '120', data_type: 'number', category: 'booking', description: 'How long rooms are held before auto-release' },
      { key: 'max_hold_per_agent', value: '5', data_type: 'number', category: 'booking', description: 'Maximum active holds per agent' },
      { key: 'auto_confirm_booking', value: 'false', data_type: 'boolean', category: 'booking', description: 'Auto-confirm bookings without hotel approval' },
      { key: 'max_advance_booking_days', value: '365', data_type: 'number', category: 'booking', description: 'How far in advance can bookings be made' },
      { key: 'free_cancel_hours_before', value: '48', data_type: 'number', category: 'booking', description: 'Free cancellation window hours before check-in' },

      // Platform settings
      { key: 'platform_name', value: 'Kashmir B2B Platform', data_type: 'string', category: 'platform', description: 'Platform display name' },
      { key: 'support_phone', value: '+919906000000', data_type: 'string', category: 'platform', description: 'Platform support phone' },
      { key: 'support_email', value: 'support@kashmirb2b.com', data_type: 'string', category: 'platform', description: 'Platform support email' },
      { key: 'booking_prefix', value: 'KBB', data_type: 'string', category: 'platform', description: 'Prefix for booking reference numbers' },
    ];

    for (const setting of defaults) {
      await this.settingsRepo.save(this.settingsRepo.create(setting));
    }
  }

  async get(key: string): Promise<any> {
    const setting = await this.settingsRepo.findOne({ where: { key } });
    if (!setting) return null;

    switch (setting.data_type) {
      case 'number': return parseFloat(setting.value);
      case 'boolean': return setting.value === 'true';
      case 'json': return JSON.parse(setting.value);
      default: return setting.value;
    }
  }

  async getAll(): Promise<PlatformSetting[]> {
    return this.settingsRepo.find({ order: { category: 'ASC', key: 'ASC' } });
  }

  async getByCategory(category: string): Promise<PlatformSetting[]> {
    return this.settingsRepo.find({ where: { category }, order: { key: 'ASC' } });
  }

  async update(key: string, value: string): Promise<PlatformSetting> {
    const setting = await this.settingsRepo.findOne({ where: { key } });
    if (!setting) throw new NotFoundException(`Setting '${key}' not found`);
    setting.value = value;
    return this.settingsRepo.save(setting);
  }

  async getBookingConfig() {
    return {
      hold_duration_minutes: await this.get('hold_duration_minutes') || 120,
      max_hold_per_agent: await this.get('max_hold_per_agent') || 5,
      auto_confirm_booking: await this.get('auto_confirm_booking') ?? false,
      max_advance_booking_days: await this.get('max_advance_booking_days') || 365,
      free_cancel_hours_before: await this.get('free_cancel_hours_before') || 48,
    };
  }

  async isEscrowEnabled(): Promise<boolean> {
    return (await this.get('escrow_enabled')) ?? false;
  }
}
EOF

cat > src/platform-settings/platform-settings.controller.ts << 'EOF'
import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { PlatformSettingsService } from './platform-settings.service';
import { UpdateSettingDto } from './dto';
import { JwtAuthGuard, RolesGuard } from '../common/guards';
import { Roles } from '../common/decorators';
import { UserRole } from '../common/enums';

@Controller('settings')
export class PlatformSettingsController {
  constructor(private readonly settingsService: PlatformSettingsService) {}

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  getAll() {
    return this.settingsService.getAll();
  }

  @Get('category/:category')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  getByCategory(@Param('category') category: string) {
    return this.settingsService.getByCategory(category);
  }

  @Patch(':key')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  update(@Param('key') key: string, @Body() updateDto: UpdateSettingDto) {
    return this.settingsService.update(key, updateDto.value);
  }
}
EOF

cat > src/platform-settings/platform-settings.module.ts << 'EOF'
import { Module, Global } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PlatformSettingsController } from './platform-settings.controller';
import { PlatformSettingsService } from './platform-settings.service';
import { PlatformSetting } from './entities/platform-setting.entity';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([PlatformSetting])],
  controllers: [PlatformSettingsController],
  providers: [PlatformSettingsService],
  exports: [PlatformSettingsService],
})
export class PlatformSettingsModule {}
EOF

echo "✅ Platform Settings module created"

# ══════════════════════════════════════════════
# STEP 3: AGENT PREFERRED HOTELS
# ══════════════════════════════════════════════
echo ""
echo "⭐ Creating Agent Preferred Hotels module..."

mkdir -p src/agent-preferences/entities
mkdir -p src/agent-preferences/dto

cat > src/agent-preferences/entities/preferred-hotel.entity.ts << 'EOF'
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Hotel } from '../../hotels/entities/hotel.entity';

@Entity('agent_preferred_hotels')
@Unique(['agent_id', 'hotel_id'])
export class PreferredHotel {
  @PrimaryGeneratedColumn('uuid')
  id: string;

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

  @Column({ type: 'varchar', length: 100, nullable: true })
  destination: string; // Srinagar, Pahalgam, etc.

  @Column({ type: 'text', nullable: true })
  notes: string; // Agent's private notes about this hotel

  @Column({ type: 'smallint', default: 0 })
  priority: number; // 1 = top preference in that destination

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;
}
EOF

cat > src/agent-preferences/dto/add-preferred-hotel.dto.ts << 'EOF'
import { IsUUID, IsNotEmpty, IsOptional, IsString, IsNumber, Min } from 'class-validator';

export class AddPreferredHotelDto {
  @IsUUID()
  @IsNotEmpty()
  hotel_id: string;

  @IsString()
  @IsOptional()
  destination?: string;

  @IsString()
  @IsOptional()
  notes?: string;

  @IsNumber()
  @Min(0)
  @IsOptional()
  priority?: number;
}
EOF

cat > src/agent-preferences/dto/index.ts << 'EOF'
export { AddPreferredHotelDto } from './add-preferred-hotel.dto';
EOF

cat > src/agent-preferences/agent-preferences.service.ts << 'EOF'
import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PreferredHotel } from './entities/preferred-hotel.entity';
import { AddPreferredHotelDto } from './dto';

@Injectable()
export class AgentPreferencesService {
  constructor(
    @InjectRepository(PreferredHotel)
    private readonly prefRepo: Repository<PreferredHotel>,
  ) {}

  // Add a hotel to preferred list
  async addPreferred(agentId: string, dto: AddPreferredHotelDto): Promise<PreferredHotel> {
    const existing = await this.prefRepo.findOne({
      where: { agent_id: agentId, hotel_id: dto.hotel_id },
    });

    if (existing) {
      throw new ConflictException('This hotel is already in your preferred list');
    }

    const pref = this.prefRepo.create({
      agent_id: agentId,
      hotel_id: dto.hotel_id,
      destination: dto.destination,
      notes: dto.notes,
      priority: dto.priority || 0,
    });

    return this.prefRepo.save(pref);
  }

  // Get agent's preferred hotels (optionally by destination)
  async getPreferred(agentId: string, destination?: string): Promise<PreferredHotel[]> {
    const query = this.prefRepo
      .createQueryBuilder('pref')
      .leftJoinAndSelect('pref.hotel', 'hotel')
      .where('pref.agent_id = :agentId', { agentId })
      .orderBy('pref.priority', 'DESC')
      .addOrderBy('pref.created_at', 'ASC');

    if (destination) {
      query.andWhere('LOWER(pref.destination) = LOWER(:dest)', { dest: destination });
    }

    return query.getMany();
  }

  // Get preferred hotel IDs for a destination (used by search)
  async getPreferredHotelIds(agentId: string, destination?: string): Promise<string[]> {
    const prefs = await this.getPreferred(agentId, destination);
    return prefs.map(p => p.hotel_id);
  }

  // Remove from preferred list
  async removePreferred(agentId: string, hotelId: string): Promise<{ message: string }> {
    const pref = await this.prefRepo.findOne({
      where: { agent_id: agentId, hotel_id: hotelId },
    });

    if (!pref) throw new NotFoundException('Hotel not in your preferred list');

    await this.prefRepo.remove(pref);
    return { message: 'Hotel removed from preferred list' };
  }

  // Update notes or priority
  async updatePreferred(
    agentId: string,
    hotelId: string,
    updates: { notes?: string; priority?: number },
  ): Promise<PreferredHotel> {
    const pref = await this.prefRepo.findOne({
      where: { agent_id: agentId, hotel_id: hotelId },
    });

    if (!pref) throw new NotFoundException('Hotel not in your preferred list');

    if (updates.notes !== undefined) pref.notes = updates.notes;
    if (updates.priority !== undefined) pref.priority = updates.priority;

    return this.prefRepo.save(pref);
  }
}
EOF

cat > src/agent-preferences/agent-preferences.controller.ts << 'EOF'
import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { AgentPreferencesService } from './agent-preferences.service';
import { AddPreferredHotelDto } from './dto';
import { JwtAuthGuard, RolesGuard } from '../common/guards';
import { Roles, CurrentUser } from '../common/decorators';
import { UserRole } from '../common/enums';

@Controller('agent-preferences')
export class AgentPreferencesController {
  constructor(private readonly prefService: AgentPreferencesService) {}

  // Add hotel to preferred list
  @Post('preferred-hotels')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.AGENT)
  addPreferred(@CurrentUser() user: any, @Body() dto: AddPreferredHotelDto) {
    return this.prefService.addPreferred(user.id, dto);
  }

  // Get my preferred hotels
  @Get('preferred-hotels')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.AGENT)
  getPreferred(@CurrentUser() user: any, @Query('destination') destination?: string) {
    return this.prefService.getPreferred(user.id, destination);
  }

  // Update notes/priority for a preferred hotel
  @Patch('preferred-hotels/:hotelId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.AGENT)
  updatePreferred(
    @CurrentUser() user: any,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Body() updates: { notes?: string; priority?: number },
  ) {
    return this.prefService.updatePreferred(user.id, hotelId, updates);
  }

  // Remove hotel from preferred list
  @Delete('preferred-hotels/:hotelId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.AGENT)
  removePreferred(
    @CurrentUser() user: any,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
  ) {
    return this.prefService.removePreferred(user.id, hotelId);
  }
}
EOF

cat > src/agent-preferences/agent-preferences.module.ts << 'EOF'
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
EOF

echo "✅ Agent Preferred Hotels module created"

# ══════════════════════════════════════════════
# STEP 4: AGENT RATE PLANS (Hotel sets private rates per agent)
# ══════════════════════════════════════════════
echo ""
echo "💰 Creating Agent Rate Plans module..."

mkdir -p src/agent-rate-plans/entities
mkdir -p src/agent-rate-plans/dto

cat > src/agent-rate-plans/entities/agent-rate-plan.entity.ts << 'EOF'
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
import { User } from '../../users/entities/user.entity';
import { Hotel } from '../../hotels/entities/hotel.entity';
import { RoomType } from '../../room-types/entities/room-type.entity';
import { RateType } from '../../common/enums';

@Entity('agent_rate_plans')
@Unique(['hotel_id', 'agent_id', 'room_type_id'])
export class AgentRatePlan {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // Which hotel is offering the rate
  @Column({ type: 'uuid' })
  hotel_id: string;

  @ManyToOne(() => Hotel)
  @JoinColumn({ name: 'hotel_id' })
  hotel: Hotel;

  // Which agent gets the rate
  @Column({ type: 'uuid' })
  agent_id: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'agent_id' })
  agent: User;

  // Which room type (NULL = all room types in this hotel)
  @Column({ type: 'uuid', nullable: true })
  room_type_id: string | null;

  @ManyToOne(() => RoomType, { nullable: true })
  @JoinColumn({ name: 'room_type_id' })
  room_type: RoomType;

  // Rate type: discount off standard rate OR a fixed flat rate
  @Column({ type: 'enum', enum: RateType })
  rate_type: RateType;

  // If discount_percent: e.g. 25 means 25% off standard rate
  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0 })
  discount_percent: number;

  // If flat_rate: fixed price per room per night
  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  flat_rate: number | null;

  // Validity period
  @Column({ type: 'date', nullable: true })
  valid_from: string | null;

  @Column({ type: 'date', nullable: true })
  valid_to: string | null;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  // Hotel's internal notes about this agent
  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
EOF

cat > src/agent-rate-plans/dto/create-rate-plan.dto.ts << 'EOF'
import {
  IsUUID,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsNumber,
  IsString,
  IsDateString,
  IsBoolean,
  Min,
  Max,
} from 'class-validator';
import { RateType } from '../../common/enums';

export class CreateRatePlanDto {
  @IsUUID()
  @IsNotEmpty()
  agent_id: string;

  @IsUUID()
  @IsOptional()
  room_type_id?: string; // NULL = applies to all room types

  @IsEnum(RateType)
  @IsNotEmpty()
  rate_type: RateType;

  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  discount_percent?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  flat_rate?: number;

  @IsDateString()
  @IsOptional()
  valid_from?: string;

  @IsDateString()
  @IsOptional()
  valid_to?: string;

  @IsString()
  @IsOptional()
  notes?: string;
}
EOF

cat > src/agent-rate-plans/dto/update-rate-plan.dto.ts << 'EOF'
import {
  IsOptional,
  IsEnum,
  IsNumber,
  IsString,
  IsDateString,
  IsBoolean,
  Min,
  Max,
} from 'class-validator';
import { RateType } from '../../common/enums';

export class UpdateRatePlanDto {
  @IsEnum(RateType)
  @IsOptional()
  rate_type?: RateType;

  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  discount_percent?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  flat_rate?: number;

  @IsDateString()
  @IsOptional()
  valid_from?: string;

  @IsDateString()
  @IsOptional()
  valid_to?: string;

  @IsBoolean()
  @IsOptional()
  is_active?: boolean;

  @IsString()
  @IsOptional()
  notes?: string;
}
EOF

cat > src/agent-rate-plans/dto/index.ts << 'EOF'
export { CreateRatePlanDto } from './create-rate-plan.dto';
export { UpdateRatePlanDto } from './update-rate-plan.dto';
EOF

cat > src/agent-rate-plans/agent-rate-plans.service.ts << 'EOF'
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AgentRatePlan } from './entities/agent-rate-plan.entity';
import { HotelsService } from '../hotels/hotels.service';
import { CreateRatePlanDto, UpdateRatePlanDto } from './dto';
import { RateType } from '../common/enums';

@Injectable()
export class AgentRatePlansService {
  constructor(
    @InjectRepository(AgentRatePlan)
    private readonly ratePlanRepo: Repository<AgentRatePlan>,
    private readonly hotelsService: HotelsService,
  ) {}

  // ── Hotel creates a rate plan for an agent ──
  async create(hotelUserId: string, dto: CreateRatePlanDto): Promise<AgentRatePlan> {
    const hotel = await this.hotelsService.findByUserId(hotelUserId);

    // Validate rate type has correct data
    if (dto.rate_type === RateType.DISCOUNT_PERCENT && (!dto.discount_percent || dto.discount_percent <= 0)) {
      throw new BadRequestException('discount_percent is required for discount_percent rate type');
    }
    if (dto.rate_type === RateType.FLAT_RATE && (!dto.flat_rate || dto.flat_rate <= 0)) {
      throw new BadRequestException('flat_rate is required for flat_rate rate type');
    }

    const ratePlan = this.ratePlanRepo.create({
      hotel_id: hotel.id,
      agent_id: dto.agent_id,
      room_type_id: dto.room_type_id || null,
      rate_type: dto.rate_type,
      discount_percent: dto.discount_percent || 0,
      flat_rate: dto.flat_rate || null,
      valid_from: dto.valid_from || null,
      valid_to: dto.valid_to || null,
      notes: dto.notes || null,
    });

    return this.ratePlanRepo.save(ratePlan);
  }

  // ── Hotel views all rate plans for their hotel ──
  async getHotelRatePlans(hotelUserId: string): Promise<AgentRatePlan[]> {
    const hotel = await this.hotelsService.findByUserId(hotelUserId);
    return this.ratePlanRepo.find({
      where: { hotel_id: hotel.id },
      relations: ['agent', 'room_type'],
      order: { created_at: 'DESC' },
    });
  }

  // ── Hotel views rate plans for a specific agent ──
  async getHotelRatePlansForAgent(hotelUserId: string, agentId: string): Promise<AgentRatePlan[]> {
    const hotel = await this.hotelsService.findByUserId(hotelUserId);
    return this.ratePlanRepo.find({
      where: { hotel_id: hotel.id, agent_id: agentId },
      relations: ['room_type'],
      order: { created_at: 'DESC' },
    });
  }

  // ── Hotel updates a rate plan ──
  async update(
    hotelUserId: string,
    ratePlanId: string,
    dto: UpdateRatePlanDto,
  ): Promise<AgentRatePlan> {
    const hotel = await this.hotelsService.findByUserId(hotelUserId);
    const ratePlan = await this.ratePlanRepo.findOne({
      where: { id: ratePlanId, hotel_id: hotel.id },
    });

    if (!ratePlan) throw new NotFoundException('Rate plan not found');

    if (dto.rate_type !== undefined) ratePlan.rate_type = dto.rate_type;
    if (dto.discount_percent !== undefined) ratePlan.discount_percent = dto.discount_percent;
    if (dto.flat_rate !== undefined) ratePlan.flat_rate = dto.flat_rate;
    if (dto.valid_from !== undefined) ratePlan.valid_from = dto.valid_from;
    if (dto.valid_to !== undefined) ratePlan.valid_to = dto.valid_to;
    if (dto.is_active !== undefined) ratePlan.is_active = dto.is_active;
    if (dto.notes !== undefined) ratePlan.notes = dto.notes;

    return this.ratePlanRepo.save(ratePlan);
  }

  // ── Hotel deletes a rate plan ──
  async remove(hotelUserId: string, ratePlanId: string): Promise<{ message: string }> {
    const hotel = await this.hotelsService.findByUserId(hotelUserId);
    const ratePlan = await this.ratePlanRepo.findOne({
      where: { id: ratePlanId, hotel_id: hotel.id },
    });

    if (!ratePlan) throw new NotFoundException('Rate plan not found');
    await this.ratePlanRepo.remove(ratePlan);
    return { message: 'Rate plan deleted' };
  }

  // ── Agent views their rate plans (what hotels offer them) ──
  async getAgentRatePlans(agentId: string): Promise<AgentRatePlan[]> {
    return this.ratePlanRepo.find({
      where: { agent_id: agentId, is_active: true },
      relations: ['hotel', 'room_type'],
      order: { created_at: 'DESC' },
    });
  }

  // ═══════════════════════════════════════════
  // CORE: Get agent's rate for a specific room type
  // Used by booking engine and availability search
  // Returns the effective nightly rate for this agent
  // ═══════════════════════════════════════════
  async getAgentRate(
    agentId: string,
    hotelId: string,
    roomTypeId: string,
    standardRate: number,
    date?: string,
  ): Promise<{ rate: number; has_special_rate: boolean; rate_plan_id: string | null }> {
    // Look for specific room type rate plan first
    let ratePlan = await this.ratePlanRepo.findOne({
      where: {
        hotel_id: hotelId,
        agent_id: agentId,
        room_type_id: roomTypeId,
        is_active: true,
      },
    });

    // If no specific room type plan, check for hotel-wide plan (room_type_id IS NULL)
    if (!ratePlan) {
      ratePlan = await this.ratePlanRepo
        .createQueryBuilder('rp')
        .where('rp.hotel_id = :hotelId', { hotelId })
        .andWhere('rp.agent_id = :agentId', { agentId })
        .andWhere('rp.room_type_id IS NULL')
        .andWhere('rp.is_active = true')
        .getOne();
    }

    if (!ratePlan) {
      return { rate: standardRate, has_special_rate: false, rate_plan_id: null };
    }

    // Check validity dates
    if (date) {
      if (ratePlan.valid_from && date < ratePlan.valid_from) {
        return { rate: standardRate, has_special_rate: false, rate_plan_id: null };
      }
      if (ratePlan.valid_to && date > ratePlan.valid_to) {
        return { rate: standardRate, has_special_rate: false, rate_plan_id: null };
      }
    }

    // Calculate agent rate
    let agentRate = standardRate;

    if (ratePlan.rate_type === RateType.DISCOUNT_PERCENT) {
      agentRate = standardRate * (1 - Number(ratePlan.discount_percent) / 100);
    } else if (ratePlan.rate_type === RateType.FLAT_RATE && ratePlan.flat_rate) {
      agentRate = Number(ratePlan.flat_rate);
    }

    return {
      rate: Math.round(agentRate * 100) / 100,
      has_special_rate: true,
      rate_plan_id: ratePlan.id,
    };
  }
}
EOF

cat > src/agent-rate-plans/agent-rate-plans.controller.ts << 'EOF'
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
import { AgentRatePlansService } from './agent-rate-plans.service';
import { CreateRatePlanDto, UpdateRatePlanDto } from './dto';
import { JwtAuthGuard, RolesGuard, VerifiedGuard } from '../common/guards';
import { Roles, CurrentUser } from '../common/decorators';
import { UserRole } from '../common/enums';

@Controller('rate-plans')
export class AgentRatePlansController {
  constructor(private readonly ratePlanService: AgentRatePlansService) {}

  // ── Hotel: Create rate plan for an agent ──
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.HOTEL)
  create(@CurrentUser() user: any, @Body() dto: CreateRatePlanDto) {
    return this.ratePlanService.create(user.id, dto);
  }

  // ── Hotel: View all my rate plans ──
  @Get('my-rate-plans')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.HOTEL)
  getMyRatePlans(@CurrentUser() user: any) {
    return this.ratePlanService.getHotelRatePlans(user.id);
  }

  // ── Hotel: View rate plans for specific agent ──
  @Get('my-rate-plans/agent/:agentId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.HOTEL)
  getRatePlansForAgent(
    @CurrentUser() user: any,
    @Param('agentId', ParseUUIDPipe) agentId: string,
  ) {
    return this.ratePlanService.getHotelRatePlansForAgent(user.id, agentId);
  }

  // ── Hotel: Update rate plan ──
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.HOTEL)
  update(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRatePlanDto,
  ) {
    return this.ratePlanService.update(user.id, id, dto);
  }

  // ── Hotel: Delete rate plan ──
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.HOTEL)
  remove(@CurrentUser() user: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.ratePlanService.remove(user.id, id);
  }

  // ── Agent: View my rate plans (what hotels offer me) ──
  @Get('my-rates')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.AGENT)
  getMyRates(@CurrentUser() user: any) {
    return this.ratePlanService.getAgentRatePlans(user.id);
  }
}
EOF

cat > src/agent-rate-plans/agent-rate-plans.module.ts << 'EOF'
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
EOF

echo "✅ Agent Rate Plans module created"

# ══════════════════════════════════════════════
# STEP 5: BOOKING ENTITY (3-Layer Pricing + Spot Discount)
# ══════════════════════════════════════════════
echo ""
echo "📋 Creating Bookings module..."

mkdir -p src/bookings/entities
mkdir -p src/bookings/dto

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
import { BookingStatus, PaymentStatus } from '../../common/enums';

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

  // ── Stay details ──
  @Column({ type: 'date' })
  check_in: string;

  @Column({ type: 'date' })
  check_out: string;

  @Column({ type: 'smallint' })
  nights: number;

  @Column({ type: 'smallint' })
  rooms: number;

  @Column({ type: 'smallint', default: 2 })
  adults: number;

  @Column({ type: 'smallint', default: 0 })
  children: number;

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

  // Layer 1: Standard rate (what everyone pays)
  @Column({ type: 'decimal', precision: 12, scale: 2 })
  standard_total: number;

  // Layer 2: Agent rate (after rate plan discount)
  @Column({ type: 'decimal', precision: 12, scale: 2 })
  agent_rate_total: number;

  // Layer 2 metadata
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

  // What hotel actually receives
  @Column({ type: 'decimal', precision: 12, scale: 2 })
  hotel_payout: number;

  // Per-night breakdown (JSONB)
  @Column({ type: 'jsonb', nullable: true })
  price_breakdown: any;

  // V2 Escrow fields (dormant in V1)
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

echo "✅ Booking entity created (3-layer pricing)"

# ══════════════════════════════════════════════
# STEP 6: BOOKING DTOs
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
  Min,
  MaxLength,
} from 'class-validator';

export class CreateBookingDto {
  @IsUUID()
  @IsNotEmpty()
  room_type_id: string;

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
  @Min(1)
  @IsOptional()
  adults?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  children?: number;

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

cat > src/bookings/dto/hotel-confirm-booking.dto.ts << 'EOF'
import { IsOptional, IsString, IsNumber, Min } from 'class-validator';

export class HotelConfirmBookingDto {
  @IsString()
  @IsOptional()
  hotel_notes?: string;

  // Spot discount: hotel can adjust rate downward
  @IsNumber()
  @Min(0)
  @IsOptional()
  adjusted_rate_per_night?: number;

  @IsString()
  @IsOptional()
  discount_reason?: string;
}
EOF

cat > src/bookings/dto/cancel-booking.dto.ts << 'EOF'
import { IsString, IsNotEmpty } from 'class-validator';

export class CancelBookingDto {
  @IsString()
  @IsNotEmpty()
  reason: string;
}
EOF

cat > src/bookings/dto/index.ts << 'EOF'
export { CreateBookingDto } from './create-booking.dto';
export { HotelConfirmBookingDto } from './hotel-confirm-booking.dto';
export { CancelBookingDto } from './cancel-booking.dto';
EOF

echo "✅ Booking DTOs created"

# ══════════════════════════════════════════════
# STEP 7: BOOKING SERVICE (Full Engine)
# ══════════════════════════════════════════════
echo ""
echo "🔧 Creating Booking service..."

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
import { BookingStatus, PaymentStatus } from '../common/enums';
import { PlatformSettingsService } from '../platform-settings/platform-settings.service';
import { AgentRatePlansService } from '../agent-rate-plans/agent-rate-plans.service';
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
  ) {}

  // ── Generate booking reference ──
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

  // ═══════════════════════════════════════
  // HOLD & CREATE BOOKING (Agent action)
  // With 3-layer pricing
  // ═══════════════════════════════════════
  async holdAndCreateBooking(
    agentId: string,
    dto: CreateBookingDto,
  ): Promise<Booking> {
    const bookingConfig = await this.settingsService.getBookingConfig();
    const escrowEnabled = await this.settingsService.isEscrowEnabled();

    // Check agent hold limit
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

        if (!inv) {
          throw new BadRequestException(`No inventory available for ${dateStr}`);
        }

        if (inv.available_rooms < dto.rooms) {
          throw new ConflictException(
            `Only ${inv.available_rooms} rooms available on ${dateStr}, need ${dto.rooms}`,
          );
        }

        inventoryRows.push(inv);
      }

      // Deduct inventory
      for (const inv of inventoryRows) {
        inv.available_rooms -= dto.rooms;
        await queryRunner.manager.save(inv);
      }

      // ═══ 3-LAYER PRICING CALCULATION ═══

      let standardTotal = 0;
      let agentRateTotal = 0;
      let hasSpecialRate = false;
      let ratePlanId: string | null = null;
      const priceBreakdown: any[] = [];

      for (const inv of inventoryRows) {
        const standardRate = inv.price_override
          ? Number(inv.price_override)
          : Number(roomType.base_price);

        // Layer 2: Check agent rate plan
        const agentRateResult = await this.ratePlanService.getAgentRate(
          agentId,
          hotel.id,
          dto.room_type_id,
          standardRate,
          inv.date,
        );

        const agentRate = agentRateResult.rate;
        if (agentRateResult.has_special_rate) {
          hasSpecialRate = true;
          ratePlanId = agentRateResult.rate_plan_id;
        }

        const standardNightTotal = standardRate * dto.rooms;
        const agentNightTotal = agentRate * dto.rooms;

        standardTotal += standardNightTotal;
        agentRateTotal += agentNightTotal;

        priceBreakdown.push({
          date: inv.date,
          standard_rate: standardRate,
          agent_rate: agentRate,
          has_special_rate: agentRateResult.has_special_rate,
          rooms: dto.rooms,
          standard_subtotal: standardNightTotal,
          agent_subtotal: agentNightTotal,
        });
      }

      // Layer 3: No spot discount at booking time (hotel applies later)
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
        check_in: dto.check_in,
        check_out: dto.check_out,
        nights,
        rooms: dto.rooms,
        adults: dto.adults || 2,
        children: dto.children || 0,
        guest_name: dto.guest_name,
        guest_phone: dto.guest_phone,
        guest_email: dto.guest_email,
        special_requests: dto.special_requests,
        // 3-Layer pricing
        standard_total: standardTotal,
        agent_rate_total: agentRateTotal,
        has_special_rate: hasSpecialRate,
        rate_plan_id: ratePlanId,
        final_total: finalTotal,
        has_spot_discount: false,
        spot_discount_reason: null,
        hotel_payout: hotelPayout,
        price_breakdown: priceBreakdown,
        // V2 escrow
        platform_fee: platformFee,
        settlement_type: escrowEnabled ? 'escrow' : 'direct',
        escrow_transaction_id: null,
        // Status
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

  // ═══════════════════════════════════════
  // AGENT CONFIRMS (held → pending)
  // ═══════════════════════════════════════
  async confirmByAgent(bookingId: string, agentId: string): Promise<Booking> {
    const booking = await this.bookingRepo.findOne({
      where: { id: bookingId, agent_id: agentId },
    });

    if (!booking) throw new NotFoundException('Booking not found');

    if (booking.status !== BookingStatus.HELD) {
      throw new BadRequestException(`Cannot confirm booking with status: ${booking.status}`);
    }

    if (booking.hold_expires_at && new Date() > booking.hold_expires_at) {
      throw new BadRequestException('Hold has expired. Please create a new booking.');
    }

    const autoConfirm = await this.settingsService.get('auto_confirm_booking');

    booking.status = autoConfirm ? BookingStatus.CONFIRMED : BookingStatus.PENDING;
    booking.hold_expires_at = null as any;
    if (autoConfirm) {
      booking.confirmed_at = new Date();
    }

    return this.bookingRepo.save(booking);
  }

  // ═══════════════════════════════════════
  // HOTEL CONFIRMS (pending → confirmed)
  // With optional SPOT DISCOUNT (Layer 3)
  // ═══════════════════════════════════════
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

    if (booking.hotel.user_id !== hotelUserId) {
      throw new ForbiddenException('This booking is not for your hotel');
    }

    if (booking.status !== BookingStatus.PENDING) {
      throw new BadRequestException(`Cannot confirm booking with status: ${booking.status}`);
    }

    // ── SPOT DISCOUNT (Layer 3) ──
    if (dto.adjusted_rate_per_night !== undefined && dto.adjusted_rate_per_night > 0) {
      const newTotal = dto.adjusted_rate_per_night * booking.rooms * booking.nights;

      // Hotel can only adjust downward
      if (newTotal > booking.agent_rate_total) {
        throw new BadRequestException(
          'Adjusted rate cannot be higher than the agent rate. Use rate plans for regular pricing.',
        );
      }

      booking.final_total = newTotal;
      booking.has_spot_discount = true;
      booking.spot_discount_reason = dto.discount_reason || 'Hotel spot discount';
      booking.hotel_payout = newTotal - Number(booking.platform_fee);

      // Update price breakdown with spot rate
      if (booking.price_breakdown && Array.isArray(booking.price_breakdown)) {
        booking.price_breakdown = booking.price_breakdown.map((night: any) => ({
          ...night,
          final_rate: dto.adjusted_rate_per_night,
          final_subtotal: (dto.adjusted_rate_per_night as number) * booking.rooms,
        }));
      }
    }

    booking.status = BookingStatus.CONFIRMED;
    booking.confirmed_at = new Date();
    booking.hotel_notes = dto.hotel_notes || (null as any);

    return this.bookingRepo.save(booking);
  }

  // ═══════════════════════════════════════
  // CANCEL BOOKING (releases inventory)
  // ═══════════════════════════════════════
  async cancelBooking(
    bookingId: string,
    userId: string,
    userRole: string,
    dto: CancelBookingDto,
  ): Promise<Booking> {
    const booking = await this.bookingRepo.findOne({
      where: { id: bookingId },
      relations: ['hotel'],
    });

    if (!booking) throw new NotFoundException('Booking not found');

    if (userRole === 'agent' && booking.agent_id !== userId) {
      throw new ForbiddenException('Not your booking');
    }
    if (userRole === 'hotel' && booking.hotel.user_id !== userId) {
      throw new ForbiddenException('Not your hotel booking');
    }

    if ([BookingStatus.CANCELLED, BookingStatus.COMPLETED, BookingStatus.EXPIRED].includes(booking.status)) {
      throw new BadRequestException(`Cannot cancel booking with status: ${booking.status}`);
    }

    await this.releaseInventory(
      booking.room_type_id,
      booking.check_in,
      booking.check_out,
      booking.rooms,
    );

    booking.status = BookingStatus.CANCELLED;
    booking.cancelled_at = new Date();
    booking.cancellation_reason = dto.reason;

    return this.bookingRepo.save(booking);
  }

  // ── Release hold ──
  async releaseHold(bookingId: string, agentId: string): Promise<{ message: string }> {
    const booking = await this.bookingRepo.findOne({
      where: { id: bookingId, agent_id: agentId, status: BookingStatus.HELD },
    });

    if (!booking) throw new NotFoundException('Active hold not found');

    await this.releaseInventory(
      booking.room_type_id,
      booking.check_in,
      booking.check_out,
      booking.rooms,
    );

    booking.status = BookingStatus.EXPIRED;
    await this.bookingRepo.save(booking);

    return { message: `Hold released for booking ${booking.booking_ref}` };
  }

  // ── Mark check-in ──
  async markCheckIn(bookingId: string, hotelUserId: string): Promise<Booking> {
    const booking = await this.bookingRepo.findOne({
      where: { id: bookingId },
      relations: ['hotel'],
    });

    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.hotel.user_id !== hotelUserId) throw new ForbiddenException('Not your hotel');
    if (booking.status !== BookingStatus.CONFIRMED) {
      throw new BadRequestException('Booking must be confirmed before check-in');
    }

    booking.checked_in_at = new Date();
    return this.bookingRepo.save(booking);
  }

  // ── Mark check-out ──
  async markCheckOut(bookingId: string, hotelUserId: string): Promise<Booking> {
    const booking = await this.bookingRepo.findOne({
      where: { id: bookingId },
      relations: ['hotel'],
    });

    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.hotel.user_id !== hotelUserId) throw new ForbiddenException('Not your hotel');
    if (!booking.checked_in_at) {
      throw new BadRequestException('Guest must be checked in first');
    }

    booking.checked_out_at = new Date();
    booking.status = BookingStatus.COMPLETED;
    // V2: This would trigger escrow release

    return this.bookingRepo.save(booking);
  }

  // ── Expire stale holds ──
  async expireHolds(): Promise<{ expired: number }> {
    const expiredHolds = await this.bookingRepo.find({
      where: {
        status: BookingStatus.HELD,
        hold_expires_at: LessThan(new Date()),
      },
    });

    for (const booking of expiredHolds) {
      await this.releaseInventory(
        booking.room_type_id,
        booking.check_in,
        booking.check_out,
        booking.rooms,
      );
      booking.status = BookingStatus.EXPIRED;
      await this.bookingRepo.save(booking);
    }

    return { expired: expiredHolds.length };
  }

  // ── Release inventory helper ──
  private async releaseInventory(
    roomTypeId: string,
    checkIn: string,
    checkOut: string,
    rooms: number,
  ): Promise<void> {
    const dates: string[] = [];
    const current = new Date(checkIn);
    const end = new Date(checkOut);
    while (current < end) {
      dates.push(current.toISOString().split('T')[0]);
      current.setDate(current.getDate() + 1);
    }

    for (const dateStr of dates) {
      await this.inventoryRepo
        .createQueryBuilder()
        .update(Inventory)
        .set({ available_rooms: () => `available_rooms + ${rooms}` })
        .where('room_type_id = :rtId', { rtId: roomTypeId })
        .andWhere('date = :date', { date: dateStr })
        .execute();
    }
  }

  // ═══════════════════════════════════════
  // QUERY METHODS
  // ═══════════════════════════════════════

  async getAgentBookings(agentId: string, status?: string): Promise<Booking[]> {
    const query = this.bookingRepo
      .createQueryBuilder('b')
      .leftJoinAndSelect('b.hotel', 'hotel')
      .leftJoinAndSelect('b.room_type', 'room_type')
      .where('b.agent_id = :agentId', { agentId })
      .orderBy('b.created_at', 'DESC');

    if (status) query.andWhere('b.status = :status', { status });
    return query.getMany();
  }

  async getHotelBookings(hotelUserId: string, status?: string): Promise<Booking[]> {
    const query = this.bookingRepo
      .createQueryBuilder('b')
      .leftJoinAndSelect('b.hotel', 'hotel')
      .leftJoinAndSelect('b.room_type', 'room_type')
      .leftJoinAndSelect('b.agent', 'agent')
      .where('hotel.user_id = :uid', { uid: hotelUserId })
      .orderBy('b.created_at', 'DESC');

    if (status) query.andWhere('b.status = :status', { status });
    return query.getMany();
  }

  async getBookingById(bookingId: string): Promise<Booking> {
    const booking = await this.bookingRepo.findOne({
      where: { id: bookingId },
      relations: ['hotel', 'room_type', 'agent'],
    });
    if (!booking) throw new NotFoundException('Booking not found');
    return booking;
  }

  async getBookingByRef(ref: string): Promise<Booking> {
    const booking = await this.bookingRepo.findOne({
      where: { booking_ref: ref },
      relations: ['hotel', 'room_type', 'agent'],
    });
    if (!booking) throw new NotFoundException('Booking not found');
    return booking;
  }

  async getAllBookings(status?: string): Promise<Booking[]> {
    const query = this.bookingRepo
      .createQueryBuilder('b')
      .leftJoinAndSelect('b.hotel', 'hotel')
      .leftJoinAndSelect('b.room_type', 'room_type')
      .leftJoinAndSelect('b.agent', 'agent')
      .orderBy('b.created_at', 'DESC');

    if (status) query.andWhere('b.status = :status', { status });
    return query.getMany();
  }
}
EOF

echo "✅ Booking service created (3-layer pricing + spot discount)"

# ══════════════════════════════════════════════
# STEP 8: BOOKING CONTROLLER
# ══════════════════════════════════════════════

cat > src/bookings/bookings.controller.ts << 'EOF'
import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { BookingsService } from './bookings.service';
import {
  CreateBookingDto,
  HotelConfirmBookingDto,
  CancelBookingDto,
} from './dto';
import { JwtAuthGuard, RolesGuard, VerifiedGuard } from '../common/guards';
import { Roles, CurrentUser } from '../common/decorators';
import { UserRole } from '../common/enums';

@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  // Agent: Hold rooms
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.AGENT)
  createBooking(@CurrentUser() user: any, @Body() dto: CreateBookingDto) {
    return this.bookingsService.holdAndCreateBooking(user.id, dto);
  }

  // Agent: Confirm (held → pending)
  @Patch(':id/confirm')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.AGENT)
  confirmByAgent(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: any) {
    return this.bookingsService.confirmByAgent(id, user.id);
  }

  // Agent: Release hold
  @Delete(':id/hold')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.AGENT)
  releaseHold(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: any) {
    return this.bookingsService.releaseHold(id, user.id);
  }

  // Agent: My bookings
  @Get('my-bookings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.AGENT)
  getMyBookings(@CurrentUser() user: any, @Query('status') status?: string) {
    return this.bookingsService.getAgentBookings(user.id, status);
  }

  // Hotel: View incoming bookings
  @Get('hotel-bookings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.HOTEL)
  getHotelBookings(@CurrentUser() user: any, @Query('status') status?: string) {
    return this.bookingsService.getHotelBookings(user.id, status);
  }

  // Hotel: Confirm with optional spot discount
  @Patch(':id/hotel-confirm')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.HOTEL)
  confirmByHotel(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: any,
    @Body() dto: HotelConfirmBookingDto,
  ) {
    return this.bookingsService.confirmByHotel(id, user.id, dto);
  }

  // Hotel: Check-in
  @Patch(':id/check-in')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.HOTEL)
  markCheckIn(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: any) {
    return this.bookingsService.markCheckIn(id, user.id);
  }

  // Hotel: Check-out
  @Patch(':id/check-out')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.HOTEL)
  markCheckOut(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: any) {
    return this.bookingsService.markCheckOut(id, user.id);
  }

  // Cancel (agent, hotel, or admin)
  @Patch(':id/cancel')
  @UseGuards(JwtAuthGuard)
  cancelBooking(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: any,
    @Body() dto: CancelBookingDto,
  ) {
    return this.bookingsService.cancelBooking(id, user.id, user.role, dto);
  }

  // Lookup by reference
  @Get('ref/:ref')
  @UseGuards(JwtAuthGuard)
  getByRef(@Param('ref') ref: string) {
    return this.bookingsService.getBookingByRef(ref);
  }

  // View booking details
  @Get(':id')
  @UseGuards(JwtAuthGuard)
  getBooking(@Param('id', ParseUUIDPipe) id: string) {
    return this.bookingsService.getBookingById(id);
  }

  // Admin: All bookings
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  getAllBookings(@Query('status') status?: string) {
    return this.bookingsService.getAllBookings(status);
  }

  // Admin: Expire stale holds
  @Post('system/expire-holds')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  expireHolds() {
    return this.bookingsService.expireHolds();
  }
}
EOF

echo "✅ Booking controller created"

# ══════════════════════════════════════════════
# STEP 9: BOOKING MODULE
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

@Module({
  imports: [
    TypeOrmModule.forFeature([Booking, Inventory, RoomType, Hotel]),
    AgentRatePlansModule,
  ],
  controllers: [BookingsController],
  providers: [BookingsService],
  exports: [BookingsService],
})
export class BookingsModule {}
EOF

echo "✅ Booking module created"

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
echo "  ✅ WEEK 3 V3 SETUP COMPLETE"
echo "============================================"
echo ""
echo "New modules:"
echo "  ⚙️  Platform Settings (escrow-ready)"
echo "  ⭐ Agent Preferred Hotels"
echo "  💰 Agent Rate Plans (private pricing)"
echo "  📋 Bookings (3-layer pricing + spot discount)"
echo ""
echo "NEXT STEPS:"
echo "  1. npm install class-transformer --legacy-peer-deps"
echo "  2. npm run start:dev"
echo "  3. Test in Postman"
echo ""
echo "NEW API ENDPOINTS:"
echo ""
echo "  PLATFORM SETTINGS (Admin):"
echo "    GET   /api/settings"
echo "    GET   /api/settings/category/:category"
echo "    PATCH /api/settings/:key"
echo ""
echo "  PREFERRED HOTELS (Agent):"
echo "    POST   /api/agent-preferences/preferred-hotels"
echo "    GET    /api/agent-preferences/preferred-hotels?destination=Srinagar"
echo "    PATCH  /api/agent-preferences/preferred-hotels/:hotelId"
echo "    DELETE /api/agent-preferences/preferred-hotels/:hotelId"
echo ""
echo "  RATE PLANS (Hotel creates, Agent views):"
echo "    POST   /api/rate-plans                           (Hotel: create rate plan)"
echo "    GET    /api/rate-plans/my-rate-plans              (Hotel: view all)"
echo "    GET    /api/rate-plans/my-rate-plans/agent/:id   (Hotel: view for agent)"
echo "    PATCH  /api/rate-plans/:id                       (Hotel: update)"
echo "    DELETE /api/rate-plans/:id                       (Hotel: delete)"
echo "    GET    /api/rate-plans/my-rates                  (Agent: view my rates)"
echo ""
echo "  BOOKINGS:"
echo "    POST   /api/bookings                    (Agent: hold rooms)"
echo "    PATCH  /api/bookings/:id/confirm         (Agent: submit)"
echo "    DELETE /api/bookings/:id/hold             (Agent: release)"
echo "    GET    /api/bookings/my-bookings          (Agent: list)"
echo "    GET    /api/bookings/hotel-bookings       (Hotel: list)"
echo "    PATCH  /api/bookings/:id/hotel-confirm    (Hotel: confirm + optional spot discount)"
echo "    PATCH  /api/bookings/:id/check-in         (Hotel: guest arrived)"
echo "    PATCH  /api/bookings/:id/check-out        (Hotel: guest left → completed)"
echo "    PATCH  /api/bookings/:id/cancel           (Cancel + release inventory)"
echo "    GET    /api/bookings/ref/:ref             (Lookup by reference)"
echo "    GET    /api/bookings/:id                  (View details)"
echo "    GET    /api/bookings                      (Admin: all)"
echo "    POST   /api/bookings/system/expire-holds  (Admin: cleanup)"
echo ""
echo "3-LAYER PRICING:"
echo "  Layer 1: Standard rate (hotel inventory price)"
echo "  Layer 2: Agent rate (rate plan discount applied)"
echo "  Layer 3: Final rate (hotel spot discount at confirmation)"
echo ""
echo "============================================"
