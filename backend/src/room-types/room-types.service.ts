import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RoomType } from './entities/room-type.entity';
import { CreateRoomTypeDto, UpdateRoomTypeDto } from './dto';
import { HotelsService } from '../hotels/hotels.service';

@Injectable()
export class RoomTypesService {
  constructor(
    @InjectRepository(RoomType)
    private readonly roomTypeRepository: Repository<RoomType>,
    private readonly hotelsService: HotelsService,
  ) {}

  // ── Create room type (hotel owner) ──
  async create(userId: string, createDto: CreateRoomTypeDto): Promise<RoomType> {
    // Get hotel owned by this user
    const hotel = await this.hotelsService.findByUserId(userId);

    const roomType = this.roomTypeRepository.create({
      ...createDto,
      hotel_id: hotel.id,
    });

    return this.roomTypeRepository.save(roomType);
  }

  // ── Get room types for a hotel ──
  async findByHotelId(hotelId: string): Promise<RoomType[]> {
    return this.roomTypeRepository.find({
      where: { hotel_id: hotelId, is_active: true },
      order: { sort_order: 'ASC', base_price: 'ASC' },
    });
  }

  // ── Get my room types (hotel owner) ──
  async findMyRoomTypes(userId: string): Promise<RoomType[]> {
    const hotel = await this.hotelsService.findByUserId(userId);
    return this.roomTypeRepository.find({
      where: { hotel_id: hotel.id },
      order: { sort_order: 'ASC' },
    });
  }

  // ── Get room type by ID ──
  async findById(id: string): Promise<RoomType> {
    const roomType = await this.roomTypeRepository.findOne({
      where: { id },
      relations: ['hotel'],
    });
    if (!roomType) throw new NotFoundException('Room type not found');
    return roomType;
  }

  // ── Update room type (owner only) ──
  async update(
    roomTypeId: string,
    userId: string,
    updateDto: UpdateRoomTypeDto,
  ): Promise<RoomType> {
    const roomType = await this.findById(roomTypeId);
    const hotel = await this.hotelsService.findByUserId(userId);

    if (roomType.hotel_id !== hotel.id) {
      throw new ForbiddenException('You can only update your own room types');
    }

    Object.assign(roomType, updateDto);
    return this.roomTypeRepository.save(roomType);
  }

  async remove(roomTypeId: string, userId: string): Promise<{ message: string }> {
    const roomType = await this.findById(roomTypeId);
    const hotel = await this.hotelsService.findByUserId(userId);
    if (roomType.hotel_id !== hotel.id) {
      throw new ForbiddenException('You can only update your own room types');
    }
    roomType.is_active = false;
    await this.roomTypeRepository.save(roomType);
    return { message: 'Room type deactivated' };
  }
}
