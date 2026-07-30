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
