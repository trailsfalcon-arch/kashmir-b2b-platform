import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, In, Repository } from 'typeorm';
import { Hotel } from '../hotels/entities/hotel.entity';
import { RoomType } from '../room-types/entities/room-type.entity';
import { Inventory } from '../inventory/entities/inventory.entity';
import { RoomTypeRate, RateType as RoomRateType } from '../room-type-rates/entities/room-type-rate.entity';
import { User, AgentType } from '../users/entities/user.entity';
import { AgentRatePlansService } from '../agent-rate-plans/agent-rate-plans.service';
import { AgentPreferencesService } from '../agent-preferences/agent-preferences.service';
import { SearchAvailabilityDto } from './dto';
import { MealPlan, OccupancyType } from '../common/enums';
import { PlatformSettingsService } from '../platform-settings/platform-settings.service';
import { eachNight, todayString, addDays } from '../utils/date.utils';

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
  // Published rack rate and the agent's margin against it. Null when the hotel
  // has not published a rack rate, or when it is not above the agent rate.
  rack_rate_per_night?: number | null;
  rack_total?: number | null;
  margin_per_night?: number | null;
  margin_percent?: number | null;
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
  hotel_category?: string;
  platform_category?: string;
  is_featured?: boolean;
  agents_choice?: boolean;
  hracc_verified?: boolean;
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
    private readonly settingsService: PlatformSettingsService,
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
  // Get rate cards for a room type, filtered by agent's tier & stay dates
  // Falls back to LOCAL rates if OUTBOUND rates not configured
  // ═══════════════════════════════════════════════════════
  private async getRateCardsForAgent(
    roomTypeId: string,
    agentRateType: RoomRateType,
    dates: string[],
    mealPlanFilter?: MealPlan,
  ): Promise<{ rateCards: RoomTypeRate[]; appliedRateType: RoomRateType }> {
    const firstDate = dates[0];
    const lastDate = dates[dates.length - 1];

    const buildQuery = (rateType: RoomRateType) => {
      const qb = this.rateCardRepo
        .createQueryBuilder('rc')
        .where('rc.room_type_id = :roomTypeId', { roomTypeId })
        .andWhere('rc.is_active = true')
        .andWhere('rc.rate_type = :rateType', { rateType });

      // Overlap the stay, not contain it — booking prices per night.
      if (firstDate && lastDate) {
        qb.andWhere('(rc.valid_from IS NULL OR rc.valid_from <= :lastDate)', { lastDate });
        qb.andWhere('(rc.valid_to IS NULL OR rc.valid_to >= :firstDate)', { firstDate });
      }

      if (mealPlanFilter) {
        qb.andWhere('rc.meal_plan = :mealPlan', { mealPlan: mealPlanFilter });
      }

      return qb.getMany();
    };

    let rateCards = await buildQuery(agentRateType);

    // If agent is outbound and no outbound rates exist, fall back to local
    if (rateCards.length === 0 && agentRateType === RoomRateType.OUTBOUND) {
      const fallbackRateCards = await buildQuery(RoomRateType.LOCAL);
      if (fallbackRateCards.length > 0) {
        return { rateCards: fallbackRateCards, appliedRateType: RoomRateType.LOCAL };
      }
    }

    return { rateCards, appliedRateType: agentRateType };
  }

  /**
   * Rack rates for a room type, valid across the stay.
   * Display only. These are never fed into booking, they exist so the agent
   * can see the published price and therefore their own margin.
   */
  private async getRackCards(
    roomTypeId: string,
    dates: string[],
    mealPlanFilter?: MealPlan,
  ): Promise<Map<string, RoomTypeRate>> {
    const firstDate = dates[0];
    const lastDate = dates[dates.length - 1];

    const qb = this.rateCardRepo
      .createQueryBuilder('rc')
      .where('rc.room_type_id = :roomTypeId', { roomTypeId })
      .andWhere('rc.is_active = true')
      .andWhere('rc.rate_type = :rateType', { rateType: RoomRateType.RACK });

    if (firstDate && lastDate) {
      qb.andWhere('(rc.valid_from IS NULL OR rc.valid_from <= :lastDate)', { lastDate });
      qb.andWhere('(rc.valid_to IS NULL OR rc.valid_to >= :firstDate)', { firstDate });
    }
    if (mealPlanFilter) qb.andWhere('rc.meal_plan = :mealPlan', { mealPlan: mealPlanFilter });

    const cards = await qb.getMany();
    return new Map(cards.map((c) => [c.meal_plan as string, c]));
  }

  private cardValidOn(card: RoomTypeRate, date: string): boolean {
    if (card.valid_from && card.valid_from > date) return false;
    if (card.valid_to && card.valid_to < date) return false;
    return true;
  }

  private pickCardForDate(cards: RoomTypeRate[], date: string): RoomTypeRate | null {
    const matches = cards.filter((c) => this.cardValidOn(c, date));
    if (matches.length === 0) return null;
    matches.sort((a, b) => {
      if (a.valid_from && b.valid_from) return b.valid_from.localeCompare(a.valid_from);
      if (a.valid_from) return -1;
      if (b.valid_from) return 1;
      return 0;
    });
    return matches[0];
  }

  private occupancyBase(card: RoomTypeRate, occ: OccupancyType): number | null {
    switch (occ) {
      case OccupancyType.SINGLE:
        return card.single_available ? Number(card.single_rate) : null;
      case OccupancyType.DOUBLE:
        return card.double_available ? Number(card.double_rate) : null;
      case OccupancyType.TRIPLE:
        return card.triple_available && card.triple_rate ? Number(card.triple_rate) : null;
      case OccupancyType.QUAD:
        return card.quad_available && card.quad_rate ? Number(card.quad_rate) : null;
      default:
        return null;
    }
  }

  /** Pull the rate for one occupancy off a rack card, if the hotel published one. */
  private rackRateFor(card: RoomTypeRate | undefined, occ: OccupancyType): number | null {
    if (!card) return null;
    const raw =
      occ === OccupancyType.SINGLE ? card.single_rate
      : occ === OccupancyType.DOUBLE ? card.double_rate
      : occ === OccupancyType.TRIPLE ? card.triple_rate
      : occ === OccupancyType.QUAD ? card.quad_rate
      : null;
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 ? value : null;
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
    const nights = eachNight(dto.check_in, dto.check_out).length;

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
    const today = todayString();
    if (dto.check_in < today) {
      return { search_params: searchParams, results_count: 0, preferred_count: 0, results: [] };
    }
    const bookingConfig = await this.settingsService.getBookingConfig();
    const latestCheckIn = addDays(today, bookingConfig.max_advance_booking_days);
    if (dto.check_in > latestCheckIn) {
      return { search_params: searchParams, results_count: 0, preferred_count: 0, results: [] };
    }

    const dates = eachNight(dto.check_in, dto.check_out);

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

    if (dto.preferred_only) {
      if (preferredHotelIds.length === 0) {
        return { search_params: searchParams, results_count: 0, preferred_count: 0, results: [] };
      }
      hotelQuery = hotelQuery.andWhere('h.id IN (:...prefIds)', { prefIds: preferredHotelIds });
    }

    const hotels = await hotelQuery.getMany();

    if (hotels.length === 0) {
      return { search_params: searchParams, results_count: 0, preferred_count: 0, results: [] };
    }

    const roomTypes = await this.roomTypeRepo.find({
      where: { hotel_id: In(hotels.map(hotel => hotel.id)), is_active: true },
    });
    const roomTypesByHotel = new Map<string, RoomType[]>();
    for (const roomType of roomTypes) {
      const list = roomTypesByHotel.get(roomType.hotel_id) ?? [];
      list.push(roomType);
      roomTypesByHotel.set(roomType.hotel_id, list);
    }

    const inventoryRows = roomTypes.length === 0 ? [] : await this.inventoryRepo.find({
      where: {
        room_type_id: In(roomTypes.map(roomType => roomType.id)),
        date: Between(dates[0], dates[dates.length - 1]),
      },
    });
    const inventoryByRoomAndDate = new Map(
      inventoryRows.map(row => [`${row.room_type_id}:${row.date}`, row]),
    );

    // ── For each hotel, find available room types with TIER-AWARE rates ──
    const results: HotelResult[] = [];

    for (const hotel of hotels) {
      const hotelRoomTypes = roomTypesByHotel.get(hotel.id) ?? [];

      const roomTypeResults: RoomTypeResult[] = [];

      for (const rt of hotelRoomTypes) {
        // Check inventory availability for ALL dates
        let minAvailable = Infinity;
        let allDatesAvailable = true;

        for (const dateStr of dates) {
          const inv = inventoryByRoomAndDate.get(`${rt.id}:${dateStr}`);

          if (!inv || inv.is_closed || inv.available_rooms < dto.rooms || nights < inv.min_nights) {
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
        let { rateCards, appliedRateType } = await this.getRateCardsForAgent(
          rt.id,
          agentRateType,
          dates,
          dto.meal_plan || undefined,
        );

        // Fallback to room_type.base_price if no rate card is configured
        if (rateCards.length === 0 && rt.base_price && Number(rt.base_price) > 0) {
          rateCards = [
            {
              id: 'fallback-' + rt.id,
              room_type_id: rt.id,
              meal_plan: MealPlan.EP,
              rate_type: agentRateType,
              single_available: true,
              single_rate: Number(rt.base_price),
              double_available: true,
              double_rate: Number(rt.base_price),
              triple_available: false,
              triple_rate: null,
              quad_available: false,
              quad_rate: null,
              extra_bed_charge: 0,
              child_with_bed_rate: 0,
              child_no_bed_rate: 0,
              infant_rate: 0,
            } as any,
          ];
          appliedRateType = agentRateType;
        }

        if (rateCards.length === 0) continue;

        // Published rates, keyed by meal plan. Display only.
        const rackByMealPlan = await this.getRackCards(
          rt.id,
          dates,
          dto.meal_plan || undefined,
        );

        const cardsByMeal = new Map<string, RoomTypeRate[]>();
        for (const rc of rateCards) {
          const list = cardsByMeal.get(rc.meal_plan as string) ?? [];
          list.push(rc);
          cardsByMeal.set(rc.meal_plan as string, list);
        }

        for (const [mealPlan, cards] of cardsByMeal) {
          const occupancies: OccupancyType[] = dto.occupancy_type
            ? [dto.occupancy_type]
            : [OccupancyType.SINGLE, OccupancyType.DOUBLE, OccupancyType.TRIPLE, OccupancyType.QUAD];

          for (const occ of occupancies) {
            const nightly: { date: string; standardRate: number }[] = [];
            let extrasCard: RoomTypeRate | null = null;
            let skip = false;

            for (const dateStr of dates) {
              let card = this.pickCardForDate(cards, dateStr);
              if (!card && Number(rt.base_price) > 0 && mealPlan === MealPlan.EP
                  && (occ === OccupancyType.SINGLE || occ === OccupancyType.DOUBLE)) {
                card = {
                  single_available: true,
                  double_available: true,
                  single_rate: Number(rt.base_price),
                  double_rate: Number(rt.base_price),
                  extra_bed_charge: 0,
                  child_with_bed_rate: 0,
                  child_no_bed_rate: 0,
                  infant_rate: 0,
                } as RoomTypeRate;
              }
              if (!card) { skip = true; break; }
              const base = this.occupancyBase(card, occ);
              if (base == null || !Number.isFinite(base)) { skip = true; break; }

              const inv = inventoryByRoomAndDate.get(`${rt.id}:${dateStr}`);
              const multiplier = inv?.price_override && Number(rt.base_price) > 0
                ? Number(inv.price_override) / Number(rt.base_price)
                : 1;
              const standardRoomRate = Math.round(base * multiplier * 100) / 100;
              nightly.push({ date: dateStr, standardRate: standardRoomRate });
              if (!extrasCard) extrasCard = card;
            }
            if (skip || nightly.length !== dates.length) continue;

            const agentRateResult = await this.ratePlanService.applyPlanToNightlyRates(
              agentId,
              hotel.id,
              rt.id,
              nightly,
            );

            const agentNightlyTotal = agentRateResult.rates_by_date.reduce(
              (sum, night) => sum + night.rate,
              0,
            );
            const standardNightlyTotal = nightly.reduce((sum, n) => sum + n.standardRate, 0);
            const agentRate = Math.round((agentNightlyTotal / nights) * 100) / 100;
            const standardRate = Math.round((standardNightlyTotal / nights) * 100) / 100;
            const standardTotal = Math.round(standardNightlyTotal * dto.rooms * 100) / 100;
            const agentTotal = Math.round(agentNightlyTotal * dto.rooms * 100) / 100;

            if (dto.min_price && agentRate < dto.min_price) continue;
            if (dto.max_price && agentRate > dto.max_price) continue;

            const rc = extrasCard!;
            roomTypeResults.push({
              room_type_id: rt.id,
              room_type_name: rt.name,
              description: rt.description,
              max_occupancy: rt.max_adults,
              amenities: rt.amenities || [],
              meal_plan: mealPlan as MealPlan,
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
              ...(() => {
                const rack = this.rackRateFor(rackByMealPlan.get(mealPlan), occ);
                if (!rack || rack <= agentRate) {
                  return { rack_rate_per_night: rack, rack_total: null, margin_per_night: null, margin_percent: null };
                }
                const marginPerNight = Math.round((rack - agentRate) * 100) / 100;
                return {
                  rack_rate_per_night: rack,
                  rack_total: Math.round(rack * dto.rooms * nights * 100) / 100,
                  margin_per_night: marginPerNight,
                  margin_percent: Math.round((marginPerNight / rack) * 100),
                };
              })(),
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
        hotel_category: hotel.hotel_category,
        platform_category: hotel.platform_category,
        is_featured: hotel.is_featured,
        agents_choice: hotel.agents_choice,
        hracc_verified: hotel.hracc_verified,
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
          hotel_category: hotel.hotel_category,
          platform_category: hotel.platform_category,
          is_featured: !!hotel.is_featured,
          agents_choice: !!hotel.agents_choice,
          hracc_verified: !!hotel.hracc_verified,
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
          occupancy_type: rt.occupancy_type,
          extra_bed_charge: rt.extra_bed_charge,
          child_with_bed_rate: rt.child_with_bed_rate,
          child_no_bed_rate: rt.child_no_bed_rate,
          infant_rate: rt.infant_rate,
          base_price: rt.standard_rate_per_night,
          amenities: rt.amenities,
        },
        meal_plan: rt.meal_plan,
        occupancy_type: rt.occupancy_type,
        extra_bed_charge: rt.extra_bed_charge,
        child_with_bed_rate: rt.child_with_bed_rate,
        child_no_bed_rate: rt.child_no_bed_rate,
        infant_rate: rt.infant_rate,
        rack_rate_per_night: rt.rack_rate_per_night ?? null,
        rack_total: rt.rack_total ?? null,
        margin_per_night: rt.margin_per_night ?? null,
        margin_percent: rt.margin_percent ?? null,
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
