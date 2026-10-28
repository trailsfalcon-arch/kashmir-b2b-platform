import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RoomTypeRate, RateType } from './entities/room-type-rate.entity';
import { RoomType } from '../room-types/entities/room-type.entity';
import { HotelsService } from '../hotels/hotels.service';
import { CreateRateCardDto, UpdateRateCardDto } from './dto';
import { MealPlan, OccupancyType } from '../common/enums';
import { todayString } from '../utils/date.utils';

@Injectable()
export class RoomTypeRatesService {
  constructor(
    @InjectRepository(RoomTypeRate)
    private readonly rateRepo: Repository<RoomTypeRate>,
    @InjectRepository(RoomType)
    private readonly roomTypeRepo: Repository<RoomType>,
    private readonly hotelsService: HotelsService,
  ) {}

  async create(hotelUserId: string, dto: CreateRateCardDto): Promise<RoomTypeRate> {
    const roomType = await this.roomTypeRepo.findOne({
      where: { id: dto.room_type_id },
      relations: ['hotel'],
    });
    if (!roomType) throw new NotFoundException('Room type not found');
    if (roomType.hotel.user_id !== hotelUserId) throw new ForbiddenException('Not your room type');

    const rateType: RateType = (dto.rate_type as RateType) || RateType.LOCAL;

    // Validate validity dates if both provided
    if (dto.valid_from && dto.valid_to && dto.valid_from > dto.valid_to) {
      throw new BadRequestException('valid_from must be before valid_to');
    }

    const validFrom = dto.valid_from || null;
    const validTo = dto.valid_to || null;

    // Reject overlapping periods so rate selection remains deterministic.
    const qb = this.rateRepo.createQueryBuilder('rate')
      .where('rate.room_type_id = :roomTypeId', { roomTypeId: dto.room_type_id })
      .andWhere('rate.meal_plan = :mealPlan', { mealPlan: dto.meal_plan })
      .andWhere('rate.rate_type = :rateType', { rateType })
      .andWhere('(rate.valid_to IS NULL OR :validFrom IS NULL OR rate.valid_to >= :validFrom)', { validFrom })
      .andWhere('(rate.valid_from IS NULL OR :validTo IS NULL OR rate.valid_from <= :validTo)', { validTo });

    const existing = await qb.getOne();
    if (existing) {
      throw new BadRequestException(
        `Rate card for ${dto.meal_plan} (${rateType}) overlaps an existing validity period`,
      );
    }

    const rate = this.rateRepo.create({
      room_type_id: dto.room_type_id,
      meal_plan: dto.meal_plan,
      rate_type: rateType,
      valid_from: validFrom,
      valid_to: validTo,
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

  async bulkCreate(hotelUserId: string, dtos: CreateRateCardDto[]): Promise<RoomTypeRate[]> {
    const results: RoomTypeRate[] = [];
    for (const dto of dtos) {
      const rateType: RateType = (dto.rate_type as RateType) || RateType.LOCAL;
      const validFrom = dto.valid_from || null;
      const validTo = dto.valid_to || null;

      try {
        const rate = await this.create(hotelUserId, dto);
        results.push(rate);
      } catch (error) {
        if (error instanceof ConflictException || error instanceof BadRequestException) {
          const qb = this.rateRepo.createQueryBuilder('rate')
            .where('rate.room_type_id = :roomTypeId', { roomTypeId: dto.room_type_id })
            .andWhere('rate.meal_plan = :mealPlan', { mealPlan: dto.meal_plan })
            .andWhere('rate.rate_type = :rateType', { rateType });

          if (validFrom) {
            qb.andWhere('rate.valid_from = :validFrom', { validFrom });
          } else {
            qb.andWhere('rate.valid_from IS NULL');
          }

          if (validTo) {
            qb.andWhere('rate.valid_to = :validTo', { validTo });
          } else {
            qb.andWhere('rate.valid_to IS NULL');
          }

          const existing = await qb.getOne();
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
            continue;
          }
        }
        throw error;
      }
    }
    return results;
  }

  async getRatesForRoomType(
    roomTypeId: string,
    rateType?: RateType,
    viewer?: { role?: string; agent_type?: string },
  ): Promise<RoomTypeRate[]> {
    const where: any = { room_type_id: roomTypeId, is_active: true };
    if (rateType) where.rate_type = rateType;
    const rates = await this.rateRepo.find({ where, order: { meal_plan: 'ASC' } });
    if (viewer?.role === 'agent') {
      const tier = viewer.agent_type === 'local' ? RateType.LOCAL : RateType.OUTBOUND;
      return rates.filter((r) => r.rate_type === RateType.RACK || r.rate_type === tier);
    }
    return rates;
  }

  async getHotelRateCards(hotelUserId: string, rateType?: string): Promise<RoomTypeRate[]> {
    const hotel = await this.hotelsService.findByUserId(hotelUserId);
    const qb = this.rateRepo
      .createQueryBuilder('rate')
      .leftJoinAndSelect('rate.room_type', 'rt')
      .where('rt.hotel_id = :hotelId', { hotelId: hotel.id });
    if (rateType) qb.andWhere('rate.rate_type = :rateType', { rateType });
    return qb
      .orderBy('rt.name', 'ASC')
      .addOrderBy('rate.rate_type', 'ASC')
      .addOrderBy('rate.meal_plan', 'ASC')
      .getMany();
  }

  async update(hotelUserId: string, rateId: string, dto: UpdateRateCardDto): Promise<RoomTypeRate> {
    const rate = await this.rateRepo.findOne({
      where: { id: rateId },
      relations: ['room_type', 'room_type.hotel'],
    });
    if (!rate) throw new NotFoundException('Rate card not found');
    if (rate.room_type.hotel.user_id !== hotelUserId) throw new ForbiddenException('Not your hotel');

    // Validate validity dates if both provided
    const newFrom = dto.valid_from !== undefined ? dto.valid_from : rate.valid_from;
    const newTo = dto.valid_to !== undefined ? dto.valid_to : rate.valid_to;
    if (newFrom && newTo && newFrom > newTo) {
      throw new BadRequestException('valid_from must be before valid_to');
    }

    if (dto.valid_from !== undefined) rate.valid_from = dto.valid_from;
    if (dto.valid_to !== undefined) rate.valid_to = dto.valid_to;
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

  async remove(hotelUserId: string, rateId: string): Promise<{ message: string }> {
    const rate = await this.rateRepo.findOne({
      where: { id: rateId },
      relations: ['room_type', 'room_type.hotel'],
    });
    if (!rate) throw new NotFoundException('Rate card not found');
    if (rate.room_type.hotel.user_id !== hotelUserId) throw new ForbiddenException('Not your hotel');
    await this.rateRepo.remove(rate);
    return { message: 'Rate card deleted' };
  }

  // ═══════════════════════════════════════════════════════
  // CORE: Get rate for a booking
  // Filters by: is_active, rate_type, AND validity period
  // Falls back to local rate if outbound not set
  // Falls back to rate with no validity restriction if
  // no date-specific rate found
  // ═══════════════════════════════════════════════════════
  async getRate(
    roomTypeId: string,
    mealPlan: MealPlan,
    occupancy: OccupancyType,
    rateType: RateType = RateType.LOCAL,
    bookingDate?: string, // YYYY-MM-DD — the check-in date to validate against
  ): Promise<{
    base_rate: number;
    extra_bed_charge: number;
    child_with_bed_rate: number;
    child_no_bed_rate: number;
    infant_rate: number;
    rate_card_id: string | null;
    rate_type: RateType;
    valid_from: string | null;
    valid_to: string | null;
  }> {
    const today = bookingDate || todayString();

    // ── Try to find a valid rate card for the requested type ──
    // A rate card is valid on a date if:
    //   (valid_from IS NULL OR valid_from <= date) AND
    //   (valid_to IS NULL OR valid_to >= date)
    let rateCard = await this.rateRepo
      .createQueryBuilder('rate')
      .where('rate.room_type_id = :roomTypeId', { roomTypeId })
      .andWhere('rate.meal_plan = :mealPlan', { mealPlan })
      .andWhere('rate.rate_type = :rateType', { rateType })
      .andWhere('rate.is_active = true')
      .andWhere(
        '(rate.valid_from IS NULL OR rate.valid_from <= :today)',
        { today },
      )
      .andWhere(
        '(rate.valid_to IS NULL OR rate.valid_to >= :today)',
        { today },
      )
      // If multiple rates match (shouldn't happen with unique constraint but just in case),
      // prefer the most specific one (longest validity window = most specific)
      .orderBy('rate.valid_from', 'DESC', 'NULLS LAST')
      .getOne();

    // ── Fallback 1: outbound not found → try local ──
    if (!rateCard && rateType === RateType.OUTBOUND) {
      rateCard = await this.rateRepo
        .createQueryBuilder('rate')
        .where('rate.room_type_id = :roomTypeId', { roomTypeId })
        .andWhere('rate.meal_plan = :mealPlan', { mealPlan })
        .andWhere('rate.rate_type = :localType', { localType: RateType.LOCAL })
        .andWhere('rate.is_active = true')
        .andWhere(
          '(rate.valid_from IS NULL OR rate.valid_from <= :today)',
          { today },
        )
        .andWhere(
          '(rate.valid_to IS NULL OR rate.valid_to >= :today)',
          { today },
        )
        .orderBy('rate.valid_from', 'DESC', 'NULLS LAST')
        .getOne();
    }

    if (!rateCard) {
      // Give a helpful error explaining why — expired vs not found
      const anyRate = await this.rateRepo.findOne({
        where: { room_type_id: roomTypeId, meal_plan: mealPlan, is_active: true },
      });
      if (anyRate) {
        throw new BadRequestException(
          `Rate card for ${mealPlan} is not valid on ${today}. ` +
          `Valid from: ${anyRate.valid_from || 'any'} to: ${anyRate.valid_to || 'any'}.`,
        );
      }
      const roomType = await this.roomTypeRepo.findOne({ where: { id: roomTypeId } });
      if (roomType && mealPlan === MealPlan.EP && Number(roomType.base_price) > 0) {
        if (![OccupancyType.SINGLE, OccupancyType.DOUBLE].includes(occupancy)) {
          throw new BadRequestException(`${occupancy} occupancy is not available on the base rate`);
        }
        return {
          base_rate: Number(roomType.base_price),
          extra_bed_charge: 0,
          child_with_bed_rate: 0,
          child_no_bed_rate: 0,
          infant_rate: 0,
          rate_card_id: null,
          rate_type: rateType,
          valid_from: null,
          valid_to: null,
        };
      }
      throw new BadRequestException(`No rate card found for meal plan ${mealPlan} on this room type`);
    }

    // ── Resolve occupancy rate ──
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
      rate_type: rateCard.rate_type as RateType,
      valid_from: rateCard.valid_from,
      valid_to: rateCard.valid_to,
    };
  }
}
