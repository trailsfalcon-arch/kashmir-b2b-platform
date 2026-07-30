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
import { SetInventoryDto } from './dto';
import { HotelsService } from '../hotels/hotels.service';

@Injectable()
export class InventoryService {
  constructor(
    @InjectRepository(Inventory)
    private readonly inventoryRepository: Repository<Inventory>,
    @InjectRepository(RoomType)
    private readonly roomTypeRepository: Repository<RoomType>,
    @InjectRepository(Hotel)
    private readonly hotelRepository: Repository<Hotel>,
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
}
