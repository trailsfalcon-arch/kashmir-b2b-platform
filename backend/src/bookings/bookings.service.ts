import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, EntityManager, LessThan } from 'typeorm';
import { Booking } from './entities/booking.entity';
import { Inventory } from '../inventory/entities/inventory.entity';
import { RoomType } from '../room-types/entities/room-type.entity';
import { Hotel } from '../hotels/entities/hotel.entity';
import { BookingStatus, PaymentStatus, OccupancyType } from '../common/enums';
import { PlatformSettingsService } from '../platform-settings/platform-settings.service';
import { AgentRatePlansService } from '../agent-rate-plans/agent-rate-plans.service';
import { RoomTypeRatesService } from '../room-type-rates/room-type-rates.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateBookingDto, HotelConfirmBookingDto, CancelBookingDto } from './dto';

@Injectable()
export class BookingsService {
  private readonly logger = new Logger(BookingsService.name);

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
    private readonly notifService: NotificationsService,
  ) {}

  // Allocated with a single atomic upsert against booking_ref_counters.
  // Reading the last ref and adding one raced: two concurrent bookings
  // computed the same number and one failed on the unique constraint.
  // Runs on the booking's own transaction so an abandoned booking does not
  // burn a reference.
  private async generateBookingRef(manager: EntityManager): Promise<string> {
    const prefix = (await this.settingsService.get('booking_prefix')) || 'KBB';
    const year = new Date().getFullYear();

    const rows = await manager.query(
      `INSERT INTO booking_ref_counters ("year", "last_value")
       VALUES ($1, 1)
       ON CONFLICT ("year")
       DO UPDATE SET "last_value" = booking_ref_counters."last_value" + 1
       RETURNING "last_value"`,
      [year],
    );

    const nextNum = Number(rows[0].last_value);
    return `${prefix}-${year}-${String(nextNum).padStart(5, '0')}`;
  }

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
  // ═══════════════════════════════════════
  async holdAndCreateBooking(
    agentId: string,
    dto: CreateBookingDto,
  ): Promise<Booking> {
    const bookingConfig = await this.settingsService.getBookingConfig();
    const escrowEnabled = await this.settingsService.isEscrowEnabled();

    const activeHolds = await this.bookingRepo.count({
      where: { agent_id: agentId, status: BookingStatus.HELD },
    });
    if (activeHolds >= bookingConfig.max_hold_per_agent) {
      throw new BadRequestException(
        `You have ${activeHolds} active holds. Maximum is ${bookingConfig.max_hold_per_agent}.`,
      );
    }

    const checkIn = new Date(dto.check_in);
    const checkOut = new Date(dto.check_out);
    const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
    if (nights <= 0) throw new BadRequestException('Check-out must be after check-in');

    const today = new Date(new Date().toDateString());
    if (checkIn < today) throw new BadRequestException('Cannot book past dates');

    const roomType = await this.roomTypeRepo.findOne({
      where: { id: dto.room_type_id },
      relations: ['hotel'],
    });
    if (!roomType) throw new NotFoundException('Room type not found');
    const hotel = roomType.hotel;

    const rateCardResult = await this.rateCardService.getRate(
      dto.room_type_id,
      dto.meal_plan,
      dto.occupancy_type,
    );

    const baseRatePerRoomNight = rateCardResult.base_rate;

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

      for (const inv of inventoryRows) {
        inv.available_rooms -= dto.rooms;
        await queryRunner.manager.save(inv);
      }

      let standardTotal = 0;
      let agentRateTotal = 0;
      let hasSpecialRate = false;
      let ratePlanId: string | null = null;
      let extraBedTotal = 0;
      let childChargesTotal = 0;
      const priceBreakdown: any[] = [];

      for (const inv of inventoryRows) {
        const dateOverrideMultiplier = inv.price_override
          ? Number(inv.price_override) / Number(roomType.base_price)
          : 1;

        const standardRoomRate = Math.round(baseRatePerRoomNight * dateOverrideMultiplier * 100) / 100;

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

        const nightExtraBed = extraBeds * rateCardResult.extra_bed_charge;
        const nightChildCharges =
          (childrenWithBed * rateCardResult.child_with_bed_rate) +
          (childrenNoBed * rateCardResult.child_no_bed_rate) +
          (infants * rateCardResult.infant_rate);
        const nightExtraCharges = nightExtraBed + nightChildCharges;

        const nightStandardSubtotal = (standardRoomRate + nightExtraCharges) * dto.rooms;
        const nightAgentSubtotal = (agentRoomRate + nightExtraCharges) * dto.rooms;

        standardTotal += nightStandardSubtotal;
        agentRateTotal += nightAgentSubtotal;
        extraBedTotal += nightExtraBed * dto.rooms;
        childChargesTotal += nightChildCharges * dto.rooms;

        priceBreakdown.push({
          date: inv.date,
          standard_room_rate: standardRoomRate,
          agent_room_rate: agentRoomRate,
          extra_charges: nightExtraCharges,
          standard_subtotal: nightStandardSubtotal,
          agent_subtotal: nightAgentSubtotal,
          final_room_rate: agentRoomRate,
          final_subtotal: nightAgentSubtotal,
        });
      }

      // Must not be `|| 5`: get() returns the number 0 for the seeded default,
      // and `0 || 5` is 5 — which quietly docked every hotel 5% of every
      // booking while the setting said the fee was off.
      const configuredFeePercent = Number(await this.settingsService.get('platform_fee_percent'));
      const platformFeePercent = Number.isFinite(configuredFeePercent) ? configuredFeePercent : 0;
      const platformFee = Math.round(agentRateTotal * platformFeePercent / 100 * 100) / 100;
      const hotelPayout = Math.round((agentRateTotal - platformFee) * 100) / 100;

      const holdMinutes = bookingConfig.hold_duration_minutes;
      const holdExpiresAt = new Date(Date.now() + holdMinutes * 60 * 1000);

      const bookingRef = await this.generateBookingRef(queryRunner.manager);

      const booking = queryRunner.manager.create(Booking, {
        booking_ref: bookingRef,
        agent_id: agentId,
        hotel_id: hotel.id,
        room_type_id: dto.room_type_id,
        check_in: dto.check_in,
        check_out: dto.check_out,
        nights,
        rooms: dto.rooms,
        // These are per-room counts, matching how the charges above are
        // computed (per-room rate × dto.rooms).
        adults_per_room: this.getAdultsForOccupancy(dto.occupancy_type),
        children_with_bed: childrenWithBed,
        children_no_bed: childrenNoBed,
        infants,
        extra_beds: extraBeds,
        meal_plan: dto.meal_plan,
        occupancy_type: dto.occupancy_type,
        guest_name: dto.guest_name,
        // undefined rather than null: TypeORM's DeepPartial rejects null, and
        // an omitted column lands as NULL anyway.
        guest_email: dto.guest_email ?? undefined,
        guest_phone: dto.guest_phone,
        special_requests: dto.special_requests ?? undefined,
        rate_per_room_night: baseRatePerRoomNight,
        standard_total: Math.round(standardTotal * 100) / 100,
        agent_rate_total: Math.round(agentRateTotal * 100) / 100,
        final_total: Math.round(agentRateTotal * 100) / 100,
        extra_bed_total: Math.round(extraBedTotal * 100) / 100,
        child_charges_total: Math.round(childChargesTotal * 100) / 100,
        has_special_rate: hasSpecialRate,
        rate_plan_id: ratePlanId ?? undefined,
        rate_card_id: rateCardResult.rate_card_id ?? undefined,
        platform_fee: platformFee,
        hotel_payout: hotelPayout,
        price_breakdown: priceBreakdown,
        status: BookingStatus.HELD,
        payment_status: escrowEnabled ? PaymentStatus.UNPAID : PaymentStatus.NOT_REQUIRED,
        hold_expires_at: holdExpiresAt,
      });

      const savedBooking = await queryRunner.manager.save(booking);
      await queryRunner.commitTransaction();

      // ── Notify hotel about new booking ──
      try {
        await this.notifService.notifyNewBooking(
          hotel.user_id,
          bookingRef,
          dto.guest_name,
          dto.check_in,
        );
      } catch (e) {
        // Don't fail the booking if notification fails
      }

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

    const saved = await this.bookingRepo.save(booking);

    // ── Notify hotel that agent confirmed ──
    try {
      const hotel = await this.hotelRepo.findOne({ where: { id: booking.hotel_id } });
      if (hotel) {
        await this.notifService.notifyNewBooking(
          hotel.user_id,
          booking.booking_ref,
          booking.guest_name,
          booking.check_in,
        );
      }
    } catch (e) {}

    return saved;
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
    booking.hotel_notes = dto.hotel_notes ?? null;

    const saved = await this.bookingRepo.save(booking);

    // ── Notify agent that booking is confirmed ──
    try {
      await this.notifService.notifyBookingConfirmed(
        booking.agent_id,
        booking.booking_ref,
        booking.hotel.hotel_name,
      );
    } catch (e) {}

    return saved;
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

    const saved = await this.bookingRepo.save(booking);

    // ── Notify the other party about cancellation ──
    try {
      if (userRole === 'hotel') {
        // Hotel cancelled → notify agent
        await this.notifService.notifyBookingCancelled(
          booking.agent_id,
          booking.booking_ref,
          booking.hotel.hotel_name,
          dto.reason,
        );
      } else if (userRole === 'agent') {
        // Agent cancelled → notify hotel
        const hotel = booking.hotel;
        if (hotel) {
          await this.notifService.notifyBookingCancelled(
            hotel.user_id,
            booking.booking_ref,
            hotel.hotel_name,
            dto.reason,
          );
        }
      }
    } catch (e) {}

    return saved;
  }

  async releaseHold(bookingId: string, agentId: string): Promise<{ message: string }> {
    const booking = await this.bookingRepo.findOne({
      where: { id: bookingId, agent_id: agentId, status: BookingStatus.HELD },
    });
    if (!booking) throw new NotFoundException('Active hold not found');
    if (!(await this.claimHeldBooking(booking.id))) {
      throw new NotFoundException('Active hold not found');
    }
    await this.releaseInventory(booking.room_type_id, booking.check_in, booking.check_out, booking.rooms);
    return { message: `Hold released for ${booking.booking_ref}` };
  }

  // Flip HELD → EXPIRED with the status in the WHERE clause, so only one
  // caller can ever win. Returns false if someone else already claimed it —
  // releasing inventory twice would silently inflate available_rooms.
  private async claimHeldBooking(bookingId: string): Promise<boolean> {
    const res = await this.bookingRepo
      .createQueryBuilder()
      .update(Booking)
      .set({ status: BookingStatus.EXPIRED })
      .where('id = :id', { id: bookingId })
      .andWhere('status = :held', { held: BookingStatus.HELD })
      .execute();
    return !!res.affected;
  }

  // Runs on a timer because an expired hold that is never swept keeps the
  // rooms out of inventory permanently.
  @Cron(CronExpression.EVERY_5_MINUTES)
  async expireHoldsJob(): Promise<void> {
    try {
      const { expired } = await this.expireHolds();
      if (expired > 0) {
        this.logger.log(`Released ${expired} expired hold(s)`);
      }
    } catch (err) {
      this.logger.error(`Hold expiry sweep failed: ${(err as Error).message}`);
    }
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
    const candidates = await this.bookingRepo.find({
      where: { status: BookingStatus.HELD, hold_expires_at: LessThan(new Date()) },
    });

    let expired = 0;
    for (const b of candidates) {
      // Claim before releasing, never the other way round — a concurrent
      // sweep or a manual /system/expire-holds call must not double-credit.
      if (!(await this.claimHeldBooking(b.id))) continue;
      await this.releaseInventory(b.room_type_id, b.check_in, b.check_out, b.rooms);
      expired++;
    }
    return { expired };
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

  // Only the booking's own agent, the hosting hotel, or an admin may read it.
  // Booking refs are sequential, so without this an authenticated competitor
  // could enumerate every booking on the platform along with its rates.
  private assertCanViewBooking(booking: Booking, userId: string, userRole: string): void {
    if (userRole === 'admin') return;
    if (userRole === 'agent' && booking.agent_id === userId) return;
    if (userRole === 'hotel' && booking.hotel?.user_id === userId) return;
    // Deliberately 404, not 403 — a 403 would confirm the ref exists.
    throw new NotFoundException('Booking not found');
  }

  async getBookingById(id: string, userId: string, userRole: string): Promise<Booking> {
    const b = await this.bookingRepo.findOne({ where: { id }, relations: ['hotel', 'room_type', 'agent'] });
    if (!b) throw new NotFoundException('Booking not found');
    this.assertCanViewBooking(b, userId, userRole);
    return b;
  }

  async getBookingByRef(ref: string, userId: string, userRole: string): Promise<Booking> {
    const b = await this.bookingRepo.findOne({ where: { booking_ref: ref }, relations: ['hotel', 'room_type', 'agent'] });
    if (!b) throw new NotFoundException('Booking not found');
    this.assertCanViewBooking(b, userId, userRole);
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
