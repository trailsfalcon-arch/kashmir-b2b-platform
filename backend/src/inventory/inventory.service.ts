import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { Inventory } from './entities/inventory.entity';
import { RoomType } from '../room-types/entities/room-type.entity';
import { Hotel } from '../hotels/entities/hotel.entity';
import { RoomTypeRate, RateType as RoomRateType } from '../room-type-rates/entities/room-type-rate.entity';
import { User, AgentType } from '../users/entities/user.entity';
import { SetInventoryDto, CheckAvailabilityDto } from './dto';
import { HotelsService } from '../hotels/hotels.service';
import { AgentRatePlansService } from '../agent-rate-plans/agent-rate-plans.service';

export interface AvailabilityResult {
  hotel: {
    id: string;
    name: string;
    city: string;
    area: string;
    star_rating: number;
    check_in_time: string;
    check_out_time: string;
  };
  room_type: {
    id: string;
    name: string;
    max_adults: number;
    max_children: number;
    meal_plan: string;
    base_price: number;
    amenities: string[];
  };
  availability: {
    rooms_available: number;
    rooms_requested: number;
    nights: number;
    total_price: number;
    price_per_night: { date: string; price: number }[];
  };
  // Rate differentiation fields
  rate_info: {
    agent_rate_type: string;       // 'local' or 'outbound'
    applied_rate_type: string;     // Which tier was actually used (could be fallback)
    tier_rate_per_night: number;   // Rate from tier rate card
    agent_rate_per_night: number;  // Final rate after agent-specific discount
    has_special_rate: boolean;     // Agent has a private rate plan
    rate_source: string;           // 'tier_rate_card' | 'agent_rate_plan' | 'base_price'
  };
}

@Injectable()
export class InventoryService {
  constructor(
    @InjectRepository(Inventory)
    private readonly inventoryRepository: Repository<Inventory>,
    @InjectRepository(RoomType)
    private readonly roomTypeRepository: Repository<RoomType>,
    @InjectRepository(Hotel)
    private readonly hotelRepository: Repository<Hotel>,
    @InjectRepository(RoomTypeRate)
    private readonly rateCardRepo: Repository<RoomTypeRate>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly hotelsService: HotelsService,
    private readonly ratePlanService: AgentRatePlansService,
  ) {}

  // ═══════════════════════════════════════════════════════
  // Resolve which rate tier applies for this agent
  // ═══════════════════════════════════════════════════════
  private async resolveAgentRateType(agentId: string): Promise<RoomRateType> {
    const user = await this.userRepo.findOne({
      where: { id: agentId },
      select: ['id', 'agent_type'],
    });

    if (!user || !user.agent_type) {
      return RoomRateType.OUTBOUND; // Safe default — higher rates
    }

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
  // Get the best rate for a room type based on agent tier
  // Priority: Agent-specific rate > Tier rate card > Base price
  // ═══════════════════════════════════════════════════════
  private async resolveRate(
    agentId: string,
    hotelId: string,
    roomTypeId: string,
    mealPlan: string,
    basePriceFromRoomType: number,
    agentRateType: RoomRateType,
  ): Promise<{
    tierRate: number;
    agentRate: number;
    hasSpecialRate: boolean;
    appliedRateType: string;
    rateSource: string;
  }> {
    // Step 1: Try to find tier rate card matching agent's tier
    let rateCard = await this.rateCardRepo.findOne({
      where: {
        room_type_id: roomTypeId,
        meal_plan: mealPlan as any,
        rate_type: agentRateType,
        is_active: true,
      },
    });

    let appliedRateType = agentRateType;

    // Step 2: Fallback — if outbound and no outbound card, use local
    if (!rateCard && agentRateType === RoomRateType.OUTBOUND) {
      rateCard = await this.rateCardRepo.findOne({
        where: {
          room_type_id: roomTypeId,
          meal_plan: mealPlan as any,
          rate_type: RoomRateType.LOCAL,
          is_active: true,
        },
      });
      if (rateCard) {
        appliedRateType = RoomRateType.LOCAL;
      }
    }

    // Step 3: Get rate from tier card (use double_rate as default for search results)
    let tierRate: number;
    let rateSource: string;

    if (rateCard) {
      tierRate = Number(rateCard.double_rate) || Number(rateCard.single_rate);
      rateSource = 'tier_rate_card';
    } else {
      // No rate card at all — fall back to room type base price
      tierRate = Number(basePriceFromRoomType);
      rateSource = 'base_price';
    }

    // Step 4: Check for agent-specific private rate on top
    const agentRateResult = await this.ratePlanService.getAgentRate(
      agentId,
      hotelId,
      roomTypeId,
      tierRate,
    );

    if (agentRateResult.has_special_rate) {
      rateSource = 'agent_rate_plan';
    }

    return {
      tierRate,
      agentRate: agentRateResult.rate,
      hasSpecialRate: agentRateResult.has_special_rate,
      appliedRateType: appliedRateType as string,
      rateSource,
    };
  }

  async setInventory(userId: string, setDto: SetInventoryDto): Promise<{ message: string; count: number }> {
    const hotel = await this.hotelsService.findByUserId(userId);
    const roomType = await this.roomTypeRepository.findOne({
      where: { id: setDto.room_type_id, hotel_id: hotel.id },
    });

    if (!roomType) {
      throw new ForbiddenException('Room type not found or does not belong to your hotel');
    }

    const startDate = new Date(setDto.start_date);
    const endDate = new Date(setDto.end_date);

    if (startDate > endDate) {
      throw new BadRequestException('Start date must be on or before end date');
    }

    if (startDate < new Date(new Date().toDateString())) {
      throw new BadRequestException('Cannot set inventory for past dates');
    }

    const dates: Date[] = [];
    const current = new Date(startDate);
    while (current <= endDate) {
      dates.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }

    let count = 0;
    for (const date of dates) {
      const dateStr = date.toISOString().split('T')[0];

      const existing = await this.inventoryRepository.findOne({
        where: { room_type_id: setDto.room_type_id, date: dateStr },
      });

      if (existing) {
        existing.available_rooms = setDto.available_rooms;
        if (setDto.price_override !== undefined) existing.price_override = setDto.price_override;
        if (setDto.is_closed !== undefined) existing.is_closed = setDto.is_closed;
        if (setDto.min_nights !== undefined) existing.min_nights = setDto.min_nights;
        await this.inventoryRepository.save(existing);
      } else {
        const inv = this.inventoryRepository.create({
          room_type_id: setDto.room_type_id,
          date: dateStr,
          available_rooms: setDto.available_rooms,
          price_override: setDto.price_override,
          is_closed: setDto.is_closed || false,
          min_nights: setDto.min_nights || 1,
        });
        await this.inventoryRepository.save(inv);
      }
      count++;
    }

    return { message: `Inventory set for ${count} dates`, count };
  }

  async getInventory(
    userId: string,
    roomTypeId: string,
    startDate: string,
    endDate: string,
  ): Promise<Inventory[]> {
    const hotel = await this.hotelsService.findByUserId(userId);
    const roomType = await this.roomTypeRepository.findOne({
      where: { id: roomTypeId, hotel_id: hotel.id },
    });

    if (!roomType) {
      throw new ForbiddenException('Room type not found or does not belong to your hotel');
    }

    return this.inventoryRepository.find({
      where: {
        room_type_id: roomTypeId,
        date: Between(startDate, endDate),
      },
      order: { date: 'ASC' },
    });
  }

  // ═══════════════════════════════════════════════════════════
  // AVAILABILITY SEARCH — Now tier-aware
  //
  // Rate Resolution Priority:
  //   1. Agent-specific private rate (AgentRatePlan)
  //   2. Tier rate card (local/outbound from RoomTypeRate)
  //   3. Base price from room type (last resort fallback)
  //
  // Local DMC agents → local rate cards (better prices)
  // Outbound agents → outbound rate cards (standard B2B)
  // If outbound rate not configured → falls back to local
  // ═══════════════════════════════════════════════════════════
  async checkAvailability(query: CheckAvailabilityDto, agentId?: string) {
    const checkIn = new Date(query.check_in);
    const checkOut = new Date(query.check_out);
    const nights = Math.ceil(
      (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24),
    );

    if (nights <= 0) {
      throw new BadRequestException('Check-out must be after check-in');
    }

    // Resolve agent's rate tier
    let agentRateType: RoomRateType = RoomRateType.OUTBOUND;
    if (agentId) {
      agentRateType = await this.resolveAgentRateType(agentId);
    }

    const hotels = await this.hotelRepository
      .createQueryBuilder('hotel')
      .where('LOWER(hotel.city) = LOWER(:city)', { city: query.city })
      .andWhere('hotel.status = :status', { status: 'active' })
      .getMany();

    if (hotels.length === 0) {
      return { results: [] as AvailabilityResult[], message: 'No hotels found in this city' };
    }

    const hotelIds = hotels.map((h) => h.id);

    const roomTypes = await this.roomTypeRepository
      .createQueryBuilder('rt')
      .where('rt.hotel_id IN (:...hotelIds)', { hotelIds })
      .andWhere('rt.is_active = true')
      .leftJoinAndSelect('rt.hotel', 'hotel')
      .getMany();

    const results: AvailabilityResult[] = [];

    for (const rt of roomTypes) {
      const inventory = await this.inventoryRepository
        .createQueryBuilder('inv')
        .where('inv.room_type_id = :rtId', { rtId: rt.id })
        .andWhere('inv.date >= :checkIn', { checkIn: query.check_in })
        .andWhere('inv.date < :checkOut', { checkOut: query.check_out })
        .andWhere('inv.is_closed = false')
        .andWhere('inv.available_rooms >= :rooms', { rooms: query.rooms })
        .orderBy('inv.date', 'ASC')
        .getMany();

      if (inventory.length === nights) {
        // ════════════════════════════════════════════════
        // RATE DIFFERENTIATION — resolve tier-aware pricing
        // ════════════════════════════════════════════════
        let rateInfo = {
          agent_rate_type: agentRateType as string,
          applied_rate_type: agentRateType as string,
          tier_rate_per_night: Number(rt.base_price),
          agent_rate_per_night: Number(rt.base_price),
          has_special_rate: false,
          rate_source: 'base_price',
        };

        if (agentId) {
          const resolved = await this.resolveRate(
            agentId,
            rt.hotel.id,
            rt.id,
            rt.meal_plan,
            rt.base_price,
            agentRateType,
          );

          rateInfo = {
            agent_rate_type: agentRateType as string,
            applied_rate_type: resolved.appliedRateType,
            tier_rate_per_night: resolved.tierRate,
            agent_rate_per_night: resolved.agentRate,
            has_special_rate: resolved.hasSpecialRate,
            rate_source: resolved.rateSource,
          };
        }

        // Calculate total using resolved agent rate
        const pricePerNight = rateInfo.agent_rate_per_night;
        const totalPrice = pricePerNight * query.rooms * nights;

        results.push({
          hotel: {
            id: rt.hotel.id,
            name: rt.hotel.hotel_name,
            city: rt.hotel.city,
            area: rt.hotel.area,
            star_rating: rt.hotel.star_rating,
            check_in_time: rt.hotel.check_in_time,
            check_out_time: rt.hotel.check_out_time,
          },
          room_type: {
            id: rt.id,
            name: rt.name,
            max_adults: rt.max_adults,
            max_children: rt.max_children,
            meal_plan: rt.meal_plan,
            base_price: rt.base_price,
            amenities: rt.amenities,
          },
          availability: {
            rooms_available: Math.min(...inventory.map((i) => i.available_rooms)),
            rooms_requested: query.rooms,
            nights,
            total_price: Math.round(totalPrice * 100) / 100,
            price_per_night: inventory.map((inv) => ({
              date: inv.date,
              price: pricePerNight,
            })),
          },
          rate_info: rateInfo,
        });
      }
    }

    results.sort((a, b) => a.availability.total_price - b.availability.total_price);

    return {
      search: {
        city: query.city,
        check_in: query.check_in,
        check_out: query.check_out,
        rooms: query.rooms,
        nights,
        agent_rate_type: agentRateType,
      },
      results_count: results.length,
      results,
    };
  }
}
