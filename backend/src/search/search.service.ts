import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Hotel } from '../hotels/entities/hotel.entity';
import { RoomType } from '../room-types/entities/room-type.entity';
import { Inventory } from '../inventory/entities/inventory.entity';
import { RoomTypeRate, RateType as RoomRateType } from '../room-type-rates/entities/room-type-rate.entity';
import { User, AgentType } from '../users/entities/user.entity';
import { AgentRatePlansService } from '../agent-rate-plans/agent-rate-plans.service';
import { AgentPreferencesService } from '../agent-preferences/agent-preferences.service';
import { SearchAvailabilityDto } from './dto';
import { MealPlan, OccupancyType } from '../common/enums';

export interface RoomTypeResult {
  room_type_id: string;
  room_type_name: string;
  description: string;
  max_occupancy: number;
  amenities: string[];
  // Rate card info
  meal_plan: MealPlan;
  occupancy_type: OccupancyType;
  rate_type: string;             // 'local' or 'outbound' — which tier rate was applied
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
  // Per-night agent rate across the stay (a rate plan may cover only part of it)
  rates_by_date: { date: string; rate: number }[];
}

export interface HotelResult {
  hotel_id: string;
  hotel_name: string;
  description: string;
  address: string;
  city: string;
  area: string;
  star_rating: number;
  contact_phone: string;
  check_in_time: string;
  check_out_time: string;
  accommodation_type: string;
  market_category: string;
  cover_image_url: string;
  platform_score: number;
  is_preferred: boolean;
  preferred_priority: number;
  preferred_notes: string | null;
  room_types: RoomTypeResult[];
  cheapest_agent_rate: number;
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
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly ratePlanService: AgentRatePlansService,
    private readonly prefService: AgentPreferencesService,
  ) {}

  // ═══════════════════════════════════════════════════════
  // CORE: Resolve which rate tier applies for this agent
  // Local DMC → local rates, Outbound → outbound rates
  // ═══════════════════════════════════════════════════════
  private async resolveAgentRateType(agentId: string): Promise<RoomRateType> {
    const user = await this.userRepo.findOne({
      where: { id: agentId },
      select: ['id', 'agent_type'],
    });

    if (!user || !user.agent_type) {
      // Default to outbound (higher rates) if agent type not set
      return RoomRateType.OUTBOUND;
    }

    // Map agent_type to room rate type
    // AgentType.LOCAL → RoomRateType.LOCAL (better rates)
    // AgentType.OUTBOUND → RoomRateType.OUTBOUND (standard B2B rates)
    switch (user.agent_type) {
      case AgentType.LOCAL:
        return RoomRateType.LOCAL;
      case AgentType.OUTBOUND:
        return RoomRateType.OUTBOUND;
      default:
        return RoomRateType.OUTBOUND;
    }
  }

  // ═══════════════════════════════════════════════════════
  // Get rate cards for a room type, filtered by agent's tier
  // Falls back to LOCAL rates if OUTBOUND rates not configured
  // ═══════════════════════════════════════════════════════
  private async getRateCardsForAgent(
    roomTypeId: string,
    agentRateType: RoomRateType,
    mealPlanFilter?: MealPlan,
  ): Promise<{ rateCards: RoomTypeRate[]; appliedRateType: RoomRateType }> {
    // Build base where clause
    const where: any = {
      room_type_id: roomTypeId,
      is_active: true,
      rate_type: agentRateType,
    };
    if (mealPlanFilter) where.meal_plan = mealPlanFilter;

    let rateCards = await this.rateCardRepo.find({ where });

    // If agent is outbound and no outbound rates exist, fall back to local
    if (rateCards.length === 0 && agentRateType === RoomRateType.OUTBOUND) {
      const fallbackWhere: any = {
        room_type_id: roomTypeId,
        is_active: true,
        rate_type: RoomRateType.LOCAL,
      };
      if (mealPlanFilter) fallbackWhere.meal_plan = mealPlanFilter;

      rateCards = await this.rateCardRepo.find({ where: fallbackWhere });

      if (rateCards.length > 0) {
        return { rateCards, appliedRateType: RoomRateType.LOCAL };
      }
    }

    return { rateCards, appliedRateType: agentRateType };
  }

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

    // ── Resolve agent's rate tier ──
    // Resolved before the early returns so search_params has the same shape on
    // every path; callers (and the flat projection) read nights and
    // agent_rate_type off it unconditionally.
    const agentRateType = await this.resolveAgentRateType(agentId);

    const searchParams = {
      city: dto.city,
      check_in: dto.check_in,
      check_out: dto.check_out,
      nights: Math.max(nights, 0),
      rooms: dto.rooms,
      meal_plan: dto.meal_plan || 'all',
      occupancy_type: dto.occupancy_type || 'all',
      sort_by: dto.sort_by || 'price_asc',
      agent_rate_type: agentRateType, // Show which tier was applied
    };

    if (nights <= 0) {
      return { search_params: searchParams, results_count: 0, preferred_count: 0, results: [] };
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
      .andWhere("h.status = :st", { st: "active" });

    // Hide hotels that opted out of outbound agent visibility
    if (agentRateType === RoomRateType.OUTBOUND) {
      hotelQuery = hotelQuery.andWhere(
        '(h.outbound_visible = true OR h.outbound_visible IS NULL)',
      );
    }
	  
	  

    if (dto.star_rating) {
      hotelQuery = hotelQuery.andWhere('h.star_rating = :star', {
        star: dto.star_rating,
      });
    }

    if (dto.hotel_name) {
      hotelQuery = hotelQuery.andWhere('LOWER(h.hotel_name) LIKE LOWER(:name)', {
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
      return { search_params: searchParams, results_count: 0, preferred_count: 0, results: [] };
    }

    // ── For each hotel, find available room types with TIER-AWARE rates ──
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

        // ════════════════════════════════════════════════
        // TIER-AWARE RATE CARD LOOKUP
        // Local DMC agent → local rate cards
        // Outbound agent → outbound rate cards (fallback to local)
        // ════════════════════════════════════════════════
        const { rateCards, appliedRateType } = await this.getRateCardsForAgent(
          rt.id,
          agentRateType,
          dto.meal_plan || undefined,
        );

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
            // Get base rate for this occupancy from TIER rate card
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

            // ════════════════════════════════════════════════
            // LAYER 2: Agent-specific private rate on top
            // Hotel gave this specific agent a special deal
            //
            // Priced per night across the stay, the same way the booking
            // engine prices it — a rate plan that expires mid-stay must not
            // be advertised as covering every night.
            // ════════════════════════════════════════════════
            const agentRateResult = await this.ratePlanService.getAgentRatesForDates(
              agentId,
              hotel.id,
              rt.id,
              standardRate,
              dates,
            );

            const agentNightlyTotal = agentRateResult.rates_by_date.reduce(
              (sum, night) => sum + night.rate,
              0,
            );
            // Headline "per night" figure is the stay average, so that
            // agent_rate_per_night × nights always reconciles with the total.
            const agentRate = Math.round((agentNightlyTotal / nights) * 100) / 100;

            // Calculate totals
            const standardTotal = standardRate * dto.rooms * nights;
            const agentTotal = Math.round(agentNightlyTotal * dto.rooms * 100) / 100;

            // Apply price filters on agent rate
            if (dto.min_price && agentRate < dto.min_price) continue;
            if (dto.max_price && agentRate > dto.max_price) continue;

            roomTypeResults.push({
              room_type_id: rt.id,
              room_type_name: rt.name,
              description: rt.description,
              max_occupancy: rt.max_adults,
              amenities: rt.amenities || [],
              meal_plan: rc.meal_plan,
              occupancy_type: occ,
              rate_type: appliedRateType,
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
              rates_by_date: agentRateResult.rates_by_date,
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
        hotel_name: hotel.hotel_name,
        description: hotel.description,
        address: hotel.address,
        city: hotel.city,
        area: hotel.area,
        star_rating: hotel.star_rating,
        contact_phone: hotel.contact_phone,
        check_in_time: hotel.check_in_time,
        check_out_time: hotel.check_out_time,
        accommodation_type: hotel.accommodation_type,
        market_category: hotel.market_category,
        cover_image_url: hotel.cover_image_url,
        platform_score: hotel.platform_score,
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
          return a.cheapest_agent_rate - b.cheapest_agent_rate;
      }
    });

    const preferredCount = results.filter(r => r.is_preferred).length;

    return {
      search_params: searchParams,
      results_count: results.length,
      preferred_count: preferredCount,
      results,
    };
  }

  // ═══════════════════════════════════════════════════════
  // Flat projection of searchAvailability, kept for the agent
  // SearchPage which expects one row per room type.
  //
  // This exists so there is only one availability engine. The previous
  // second implementation (InventoryService.checkAvailability) priced every
  // occupancy off double_rate and ignored the rate cards' availability
  // flags, so it could quote a price the booking engine would not honour.
  //
  // searchAvailability may return several entries per room type (one per
  // meal plan × occupancy). The agent picks meal plan and occupancy on the
  // booking screen, not here, so this collapses to the cheapest option per
  // room type and keeps the card list the same length as before.
  // ═══════════════════════════════════════════════════════
  async searchAvailabilityFlat(agentId: string, dto: SearchAvailabilityDto) {
    const nested = await this.searchAvailability(agentId, dto);

    const results = nested.results.flatMap(hotel => {
      const cheapestPerRoomType = new Map<string, RoomTypeResult>();
      for (const rt of hotel.room_types) {
        // room_types is already sorted by agent rate ascending.
        if (!cheapestPerRoomType.has(rt.room_type_id)) {
          cheapestPerRoomType.set(rt.room_type_id, rt);
        }
      }

      return [...cheapestPerRoomType.values()].map(rt => ({
        hotel: {
          id: hotel.hotel_id,
          name: hotel.hotel_name,
          city: hotel.city,
          area: hotel.area,
          star_rating: hotel.star_rating,
          check_in_time: hotel.check_in_time,
          check_out_time: hotel.check_out_time,
          accommodation_type: hotel.accommodation_type,
          market_category: hotel.market_category,
          cover_image_url: hotel.cover_image_url,
          platform_score: hotel.platform_score,
          is_preferred: hotel.is_preferred,
        },
        room_type: {
          id: rt.room_type_id,
          name: rt.room_type_name,
          max_adults: rt.max_occupancy,
          max_children: 0,
          meal_plan: rt.meal_plan,
          base_price: rt.standard_rate_per_night,
          amenities: rt.amenities,
        },
        availability: {
          rooms_available: rt.min_available_rooms,
          rooms_requested: rt.rooms_requested,
          nights: rt.nights,
          total_price: rt.agent_total,
          price_per_night: rt.rates_by_date.map(n => ({
            date: n.date,
            price: n.rate,
          })),
        },
        rate_info: {
          agent_rate_type: nested.search_params.agent_rate_type,
          applied_rate_type: rt.rate_type,
          tier_rate_per_night: rt.standard_rate_per_night,
          agent_rate_per_night: rt.agent_rate_per_night,
          has_special_rate: rt.has_special_rate,
          rate_source: rt.has_special_rate ? 'agent_rate_plan' : 'tier_rate_card',
        },
      }));
    });

    results.sort((a, b) => a.availability.total_price - b.availability.total_price);

    return {
      search: {
        city: dto.city,
        check_in: dto.check_in,
        check_out: dto.check_out,
        rooms: dto.rooms,
        nights: nested.search_params.nights,
        agent_rate_type: nested.search_params.agent_rate_type,
      },
      results_count: results.length,
      results,
    };
  }
}
