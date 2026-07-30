#!/bin/bash

# ============================================================
# KASHMIR B2B PLATFORM — WEEK 4 SETUP
# Availability Search Engine
# Preferred hotels first + Agent-specific rates + Filters
# Run from inside backend/ folder
# ============================================================

echo ""
echo "============================================"
echo "  Week 4: Availability Search Engine"
echo "============================================"
echo ""

if [ ! -f "package.json" ]; then
    echo "❌ Run this from inside backend/ folder"
    exit 1
fi

# ══════════════════════════════════════════════
# STEP 1: SEARCH DTOs
# ══════════════════════════════════════════════
echo "📋 Creating Search DTOs..."

mkdir -p src/search/dto

cat > src/search/dto/search-availability.dto.ts << 'EOF'
import {
  IsString,
  IsNotEmpty,
  IsDateString,
  IsNumber,
  IsOptional,
  IsEnum,
  IsBoolean,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { MealPlan, OccupancyType } from '../../common/enums';

export class SearchAvailabilityDto {
  // Where
  @IsString()
  @IsNotEmpty()
  city: string; // Srinagar, Pahalgam, Gulmarg, etc.

  // When
  @IsDateString()
  @IsNotEmpty()
  check_in: string;

  @IsDateString()
  @IsNotEmpty()
  check_out: string;

  // How many
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  rooms: number;

  // Meal plan filter (optional — if not set, shows all available plans)
  @IsEnum(MealPlan)
  @IsOptional()
  meal_plan?: MealPlan;

  // Occupancy filter (optional — if not set, shows all available occupancies)
  @IsEnum(OccupancyType)
  @IsOptional()
  occupancy_type?: OccupancyType;

  // Price range filters
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  min_price?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  max_price?: number;

  // Star rating filter
  @IsNumber()
  @Min(1)
  @Max(5)
  @IsOptional()
  @Type(() => Number)
  star_rating?: number;

  // Show only preferred hotels
  @IsBoolean()
  @IsOptional()
  @Type(() => Boolean)
  preferred_only?: boolean;

  // Hotel name search
  @IsString()
  @IsOptional()
  hotel_name?: string;

  // Sort: 'price_asc', 'price_desc', 'rating', 'name'
  @IsString()
  @IsOptional()
  sort_by?: string;
}
EOF

cat > src/search/dto/index.ts << 'EOF'
export { SearchAvailabilityDto } from './search-availability.dto';
EOF

echo "✅ Search DTOs created"

# ══════════════════════════════════════════════
# STEP 2: SEARCH SERVICE (Core Engine)
# ══════════════════════════════════════════════
echo ""
echo "🔧 Creating Search service..."

cat > src/search/search.service.ts << 'EOF'
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Hotel } from '../hotels/entities/hotel.entity';
import { RoomType } from '../room-types/entities/room-type.entity';
import { Inventory } from '../inventory/entities/inventory.entity';
import { RoomTypeRate } from '../room-type-rates/entities/room-type-rate.entity';
import { AgentRatePlansService } from '../agent-rate-plans/agent-rate-plans.service';
import { AgentPreferencesService } from '../agent-preferences/agent-preferences.service';
import { SearchAvailabilityDto } from './dto';
import { MealPlan, OccupancyType, RateType } from '../common/enums';

interface RoomTypeResult {
  room_type_id: string;
  room_type_name: string;
  description: string;
  max_occupancy: number;
  amenities: string[];
  // Rate card info
  meal_plan: MealPlan;
  occupancy_type: OccupancyType;
  standard_rate_per_night: number;
  agent_rate_per_night: number;
  has_special_rate: boolean;
  // Extra charges
  extra_bed_charge: number;
  child_with_bed_rate: number;
  child_no_bed_rate: number;
  infant_rate: number;
  // Availability
  min_available_rooms: number;
  // Total for stay
  standard_total: number;
  agent_total: number;
  nights: number;
  rooms_requested: number;
}

interface HotelResult {
  hotel_id: string;
  hotel_name: string;
  description: string;
  address: string;
  city: string;
  star_rating: number;
  contact_phone: string;
  is_preferred: boolean;
  preferred_priority: number;
  preferred_notes: string | null;
  room_types: RoomTypeResult[];
  cheapest_agent_rate: number; // Lowest available rate for sorting
}

@Injectable()
export class SearchService {
  constructor(
    @InjectRepository(Hotel)
    private readonly hotelRepo: Repository<Hotel>,
    @InjectRepository(RoomType)
    private readonly roomTypeRepo: Repository<RoomType>,
    @InjectRepository(Inventory)
    private readonly inventoryRepo: Repository<Inventory>,
    @InjectRepository(RoomTypeRate)
    private readonly rateCardRepo: Repository<RoomTypeRate>,
    private readonly ratePlanService: AgentRatePlansService,
    private readonly prefService: AgentPreferencesService,
  ) {}

  async searchAvailability(
    agentId: string,
    dto: SearchAvailabilityDto,
  ): Promise<{
    search_params: any;
    results_count: number;
    preferred_count: number;
    results: HotelResult[];
  }> {
    const checkIn = new Date(dto.check_in);
    const checkOut = new Date(dto.check_out);
    const nights = Math.ceil(
      (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24),
    );

    if (nights <= 0) {
      return { search_params: dto, results_count: 0, preferred_count: 0, results: [] };
    }

    // Build date array
    const dates: string[] = [];
    const current = new Date(checkIn);
    while (current < checkOut) {
      dates.push(current.toISOString().split('T')[0]);
      current.setDate(current.getDate() + 1);
    }

    // ── Get agent's preferred hotels for this city ──
    const preferredHotelIds = await this.prefService.getPreferredHotelIds(
      agentId,
      dto.city,
    );
    const preferredSet = new Set(preferredHotelIds);

    // Get preferred hotel details for notes and priority
    const preferredList = await this.prefService.getPreferred(agentId, dto.city);
    const preferredMap = new Map(
      preferredList.map(p => [p.hotel_id, { priority: p.priority, notes: p.notes }]),
    );

    // ── Find hotels in the city ──
    let hotelQuery = this.hotelRepo
      .createQueryBuilder('h')
      .where('LOWER(h.city) = LOWER(:city)', { city: dto.city })
      .andWhere('h.is_active = true');

    if (dto.star_rating) {
      hotelQuery = hotelQuery.andWhere('h.star_rating = :star', {
        star: dto.star_rating,
      });
    }

    if (dto.hotel_name) {
      hotelQuery = hotelQuery.andWhere('LOWER(h.name) LIKE LOWER(:name)', {
        name: `%${dto.hotel_name}%`,
      });
    }

    if (dto.preferred_only && preferredHotelIds.length > 0) {
      hotelQuery = hotelQuery.andWhere('h.id IN (:...prefIds)', {
        prefIds: preferredHotelIds,
      });
    }

    const hotels = await hotelQuery.getMany();

    if (hotels.length === 0) {
      return { search_params: dto, results_count: 0, preferred_count: 0, results: [] };
    }

    // ── For each hotel, find available room types with rates ──
    const results: HotelResult[] = [];

    for (const hotel of hotels) {
      // Get room types for this hotel
      const roomTypes = await this.roomTypeRepo.find({
        where: { hotel_id: hotel.id },
      });

      const roomTypeResults: RoomTypeResult[] = [];

      for (const rt of roomTypes) {
        // Check inventory availability for ALL dates
        let minAvailable = Infinity;
        let allDatesAvailable = true;

        for (const dateStr of dates) {
          const inv = await this.inventoryRepo.findOne({
            where: {
              room_type_id: rt.id,
              date: dateStr,
              is_closed: false,
            },
          });

          if (!inv || inv.available_rooms < dto.rooms) {
            allDatesAvailable = false;
            break;
          }

          if (inv.available_rooms < minAvailable) {
            minAvailable = inv.available_rooms;
          }
        }

        if (!allDatesAvailable) continue;

        // Get rate cards for this room type
        let rateCards = await this.rateCardRepo.find({
          where: { room_type_id: rt.id, is_active: true },
        });

        // Filter by meal plan if specified
        if (dto.meal_plan) {
          rateCards = rateCards.filter(rc => rc.meal_plan === dto.meal_plan);
        }

        if (rateCards.length === 0) continue;

        // For each rate card, build results with occupancy options
        for (const rc of rateCards) {
          // Determine which occupancy types to show
          const occupancies: OccupancyType[] = [];

          if (dto.occupancy_type) {
            occupancies.push(dto.occupancy_type);
          } else {
            if (rc.single_available) occupancies.push(OccupancyType.SINGLE);
            if (rc.double_available) occupancies.push(OccupancyType.DOUBLE);
            if (rc.triple_available && rc.triple_rate) occupancies.push(OccupancyType.TRIPLE);
            if (rc.quad_available && rc.quad_rate) occupancies.push(OccupancyType.QUAD);
          }

          for (const occ of occupancies) {
            // Get base rate for this occupancy
            let standardRate: number;
            switch (occ) {
              case OccupancyType.SINGLE:
                if (!rc.single_available) continue;
                standardRate = Number(rc.single_rate);
                break;
              case OccupancyType.DOUBLE:
                if (!rc.double_available) continue;
                standardRate = Number(rc.double_rate);
                break;
              case OccupancyType.TRIPLE:
                if (!rc.triple_available || !rc.triple_rate) continue;
                standardRate = Number(rc.triple_rate);
                break;
              case OccupancyType.QUAD:
                if (!rc.quad_available || !rc.quad_rate) continue;
                standardRate = Number(rc.quad_rate);
                break;
              default:
                continue;
            }

            // Get agent's special rate
            const agentRateResult = await this.ratePlanService.getAgentRate(
              agentId,
              hotel.id,
              rt.id,
              standardRate,
            );

            const agentRate = agentRateResult.rate;

            // Calculate totals
            const standardTotal = standardRate * dto.rooms * nights;
            const agentTotal = agentRate * dto.rooms * nights;

            // Apply price filters on agent rate
            if (dto.min_price && agentRate < dto.min_price) continue;
            if (dto.max_price && agentRate > dto.max_price) continue;

            roomTypeResults.push({
              room_type_id: rt.id,
              room_type_name: rt.name,
              description: rt.description,
              max_occupancy: rt.max_occupancy,
              amenities: rt.amenities || [],
              meal_plan: rc.meal_plan,
              occupancy_type: occ,
              standard_rate_per_night: standardRate,
              agent_rate_per_night: agentRate,
              has_special_rate: agentRateResult.has_special_rate,
              extra_bed_charge: Number(rc.extra_bed_charge),
              child_with_bed_rate: Number(rc.child_with_bed_rate),
              child_no_bed_rate: Number(rc.child_no_bed_rate),
              infant_rate: Number(rc.infant_rate),
              min_available_rooms: minAvailable,
              standard_total: standardTotal,
              agent_total: agentTotal,
              nights,
              rooms_requested: dto.rooms,
            });
          }
        }
      }

      if (roomTypeResults.length === 0) continue;

      // Sort room types by agent rate within each hotel
      roomTypeResults.sort((a, b) => a.agent_rate_per_night - b.agent_rate_per_night);

      const isPreferred = preferredSet.has(hotel.id);
      const prefData = preferredMap.get(hotel.id);

      results.push({
        hotel_id: hotel.id,
        hotel_name: hotel.name,
        description: hotel.description,
        address: hotel.address,
        city: hotel.city,
        star_rating: hotel.star_rating,
        contact_phone: hotel.contact_phone,
        is_preferred: isPreferred,
        preferred_priority: prefData?.priority || 0,
        preferred_notes: prefData?.notes || null,
        room_types: roomTypeResults,
        cheapest_agent_rate: roomTypeResults[0].agent_rate_per_night,
      });
    }

    // ── SORT RESULTS ──
    // Preferred hotels always first, then by sort criteria
    results.sort((a, b) => {
      // Preferred hotels always on top
      if (a.is_preferred && !b.is_preferred) return -1;
      if (!a.is_preferred && b.is_preferred) return 1;

      // Within preferred, sort by priority (higher priority first)
      if (a.is_preferred && b.is_preferred) {
        if (a.preferred_priority !== b.preferred_priority) {
          return b.preferred_priority - a.preferred_priority;
        }
      }

      // Then by user's sort preference
      switch (dto.sort_by) {
        case 'price_asc':
          return a.cheapest_agent_rate - b.cheapest_agent_rate;
        case 'price_desc':
          return b.cheapest_agent_rate - a.cheapest_agent_rate;
        case 'rating':
          return b.star_rating - a.star_rating;
        case 'name':
          return a.hotel_name.localeCompare(b.hotel_name);
        default:
          // Default: price ascending
          return a.cheapest_agent_rate - b.cheapest_agent_rate;
      }
    });

    const preferredCount = results.filter(r => r.is_preferred).length;

    return {
      search_params: {
        city: dto.city,
        check_in: dto.check_in,
        check_out: dto.check_out,
        nights,
        rooms: dto.rooms,
        meal_plan: dto.meal_plan || 'all',
        occupancy_type: dto.occupancy_type || 'all',
        sort_by: dto.sort_by || 'price_asc',
      },
      results_count: results.length,
      preferred_count: preferredCount,
      results,
    };
  }
}
EOF

echo "✅ Search service created"

# ══════════════════════════════════════════════
# STEP 3: SEARCH CONTROLLER
# ══════════════════════════════════════════════
echo ""
echo "🌐 Creating Search controller..."

cat > src/search/search.controller.ts << 'EOF'
import {
  Controller,
  Get,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SearchService } from './search.service';
import { SearchAvailabilityDto } from './dto';
import { JwtAuthGuard, RolesGuard, VerifiedGuard } from '../common/guards';
import { Roles, CurrentUser } from '../common/decorators';
import { UserRole } from '../common/enums';

@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  // Agent searches for available hotels
  @Get('availability')
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.AGENT)
  searchAvailability(
    @CurrentUser() user: any,
    @Query() dto: SearchAvailabilityDto,
  ) {
    return this.searchService.searchAvailability(user.id, dto);
  }
}
EOF

echo "✅ Search controller created"

# ══════════════════════════════════════════════
# STEP 4: SEARCH MODULE
# ══════════════════════════════════════════════

cat > src/search/search.module.ts << 'EOF'
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SearchController } from './search.controller';
import { SearchService } from './search.service';
import { Hotel } from '../hotels/entities/hotel.entity';
import { RoomType } from '../room-types/entities/room-type.entity';
import { Inventory } from '../inventory/entities/inventory.entity';
import { RoomTypeRate } from '../room-type-rates/entities/room-type-rate.entity';
import { AgentRatePlansModule } from '../agent-rate-plans/agent-rate-plans.module';
import { AgentPreferencesModule } from '../agent-preferences/agent-preferences.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Hotel, RoomType, Inventory, RoomTypeRate]),
    AgentRatePlansModule,
    AgentPreferencesModule,
  ],
  controllers: [SearchController],
  providers: [SearchService],
  exports: [SearchService],
})
export class SearchModule {}
EOF

echo "✅ Search module created"

# ══════════════════════════════════════════════
# STEP 5: UPDATE APP MODULE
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
import { SearchModule } from './search/search.module';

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
    SearchModule,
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
echo "  ✅ WEEK 4 SETUP COMPLETE"
echo "============================================"
echo ""
echo "New module:"
echo "  🔍 Search (Availability Search Engine)"
echo ""
echo "NEW API ENDPOINT:"
echo ""
echo "  GET /api/search/availability"
echo ""
echo "  Query Parameters:"
echo "    city          (required)  Srinagar, Pahalgam, Gulmarg"
echo "    check_in      (required)  2026-04-10"
echo "    check_out     (required)  2026-04-13"
echo "    rooms         (required)  3"
echo "    meal_plan     (optional)  EP, CP, MAP, AP"
echo "    occupancy_type(optional)  single, double, triple, quad"
echo "    min_price     (optional)  3000"
echo "    max_price     (optional)  8000"
echo "    star_rating   (optional)  4"
echo "    preferred_only(optional)  true"
echo "    hotel_name    (optional)  Dal Lake"
echo "    sort_by       (optional)  price_asc, price_desc, rating, name"
echo ""
echo "SEARCH BEHAVIOR:"
echo "  1. Finds all hotels in the city with available rooms"
echo "  2. Checks inventory for ALL requested dates"
echo "  3. Gets rate cards (meal plan × occupancy pricing)"
echo "  4. Applies agent's private rate plan discounts"
echo "  5. Marks preferred hotels with badge + priority"
echo "  6. Sorts: preferred hotels FIRST, then by price/rating"
echo ""
echo "EXAMPLE CALLS:"
echo "  Basic:    GET /api/search/availability?city=Srinagar&check_in=2026-04-10&check_out=2026-04-13&rooms=2"
echo "  Filtered: GET /api/search/availability?city=Srinagar&check_in=2026-04-10&check_out=2026-04-13&rooms=2&meal_plan=MAP&occupancy_type=double&max_price=6000"
echo "  Preferred: GET /api/search/availability?city=Srinagar&check_in=2026-04-10&check_out=2026-04-13&rooms=2&preferred_only=true"
echo ""
echo "NEXT: npm run build"
echo "============================================"
