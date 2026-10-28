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
import { Booking } from '../bookings/entities/booking.entity';
import { BookingStatus } from '../common/enums';
import { SetInventoryDto } from './dto';
import { HotelsService } from '../hotels/hotels.service';
import { eachDateInclusive, todayString } from '../utils/date.utils';

@Injectable()
export class InventoryService {
  constructor(
    @InjectRepository(Inventory)
    private readonly inventoryRepository: Repository<Inventory>,
    @InjectRepository(RoomType)
    private readonly roomTypeRepository: Repository<RoomType>,
    @InjectRepository(Hotel)
    private readonly hotelRepository: Repository<Hotel>,
    @InjectRepository(Booking)
    private readonly bookingRepo: Repository<Booking>,
    private readonly hotelsService: HotelsService,
  ) {}

  async setInventory(userId: string, setDto: SetInventoryDto): Promise<{ message: string; count: number }> {
    const hotel = await this.hotelsService.findByUserId(userId);
    const roomType = await this.roomTypeRepository.findOne({
      where: { id: setDto.room_type_id, hotel_id: hotel.id },
    });

    if (!roomType) {
      throw new ForbiddenException('Room type not found or does not belong to your hotel');
    }

    if (setDto.start_date > setDto.end_date) {
      throw new BadRequestException('Start date must be on or before end date');
    }

    if (setDto.start_date < todayString()) {
      throw new BadRequestException('Cannot set inventory for past dates');
    }

    const dateStrings = eachDateInclusive(setDto.start_date, setDto.end_date);

    let count = 0;
    for (const dateStr of dateStrings) {

      // Query all active booked/held rooms on this date so they are preserved
      const bookedResult = await this.bookingRepo
        .createQueryBuilder('b')
        .where('b.room_type_id = :rtId', { rtId: setDto.room_type_id })
        .andWhere('b.check_in <= :date', { date: dateStr })
        .andWhere('b.check_out > :date', { date: dateStr })
        .andWhere(
          '(b.status IN (:...activeStatuses) OR (b.status = :heldStatus AND (b.hold_expires_at IS NULL OR b.hold_expires_at > :now)))',
          {
            activeStatuses: [BookingStatus.PENDING, BookingStatus.CONFIRMED],
            heldStatus: BookingStatus.HELD,
            now: new Date(),
          },
        )
        .select('COALESCE(SUM(b.rooms), 0)', 'booked')
        .getRawOne();

      const activeBookedRooms = Number(bookedResult?.booked || 0);
      const availableRooms = Math.max(0, setDto.available_rooms - activeBookedRooms);

      const existing = await this.inventoryRepository.findOne({
        where: { room_type_id: setDto.room_type_id, date: dateStr },
      });

      if (existing) {
        existing.available_rooms = availableRooms;
        if (setDto.price_override !== undefined) existing.price_override = setDto.price_override;
        if (setDto.is_closed !== undefined) existing.is_closed = setDto.is_closed;
        if (setDto.min_nights !== undefined) existing.min_nights = setDto.min_nights;
        await this.inventoryRepository.save(existing);
      } else {
        const inv = this.inventoryRepository.create({
          room_type_id: setDto.room_type_id,
          date: dateStr,
          available_rooms: availableRooms,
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
}
