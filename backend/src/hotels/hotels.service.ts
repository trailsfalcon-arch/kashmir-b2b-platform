import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Hotel } from './entities/hotel.entity';
import { CreateHotelDto, UpdateHotelDto, SearchHotelDto } from './dto';

@Injectable()
export class HotelsService {
  constructor(
    @InjectRepository(Hotel)
    private readonly hotelRepository: Repository<Hotel>,
  ) {}

  // ── Create Hotel (verified hotel users only) ──
  async create(userId: string, createHotelDto: CreateHotelDto): Promise<Hotel> {
    // Check if user already has a hotel
    const existing = await this.hotelRepository.findOne({
      where: { user_id: userId },
    });
    if (existing) {
      throw new ConflictException('You already have a hotel listed. Update it instead.');
    }

    // Generate slug from hotel name
    const slug = createHotelDto.hotel_name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const hotel = this.hotelRepository.create({
      ...createHotelDto,
      user_id: userId,
      slug: `${slug}-${Date.now()}`, // Ensure uniqueness
    });

    return this.hotelRepository.save(hotel);
  }

  // ── Search Hotels (agents use this) ──
  async search(searchDto: SearchHotelDto): Promise<Hotel[]> {
    const query = this.hotelRepository
      .createQueryBuilder('hotel')
      .where('hotel.status = :status', { status: 'active' });

    if (searchDto.city) {
      query.andWhere('LOWER(hotel.city) = LOWER(:city)', { city: searchDto.city });
    }

    if (searchDto.min_rating) {
      query.andWhere('hotel.star_rating >= :rating', { rating: searchDto.min_rating });
    }

    if (searchDto.area) {
      query.andWhere('LOWER(hotel.area) LIKE LOWER(:area)', {
        area: `%${searchDto.area}%`,
      });
    }

    return query.orderBy('hotel.star_rating', 'DESC').getMany();
  }

  // ── Get hotel by ID ──
  async findById(id: string): Promise<Hotel> {
    const hotel = await this.hotelRepository.findOne({
      where: { id },
      relations: ['user'],
    });
    if (!hotel) throw new NotFoundException('Hotel not found');
    return hotel;
  }

  // ── Get hotel by owner user ID ──
  async findByUserId(userId: string): Promise<Hotel> {
    const hotel = await this.hotelRepository.findOne({
      where: { user_id: userId },
    });
    if (!hotel) throw new NotFoundException('You have not listed a hotel yet');
    return hotel;
  }

  // ── Update hotel (only owner) ──
  async update(
    hotelId: string,
    userId: string,
    updateDto: UpdateHotelDto,
  ): Promise<Hotel> {
    const hotel = await this.findById(hotelId);

    if (hotel.user_id !== userId) {
      throw new ForbiddenException('You can only update your own hotel');
    }

    Object.assign(hotel, updateDto);
    return this.hotelRepository.save(hotel);
  }

  // ── Get all hotels (Admin) ──
  async findAll(): Promise<Hotel[]> {
    return this.hotelRepository.find({
      order: { created_at: 'DESC' },
    });
  }
}
