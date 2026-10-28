import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Hotel } from './entities/hotel.entity';
import { CategoryUpgradeRequest, UpgradeRequestStatus } from './entities/category-upgrade-request.entity';
import { CreateHotelDto, UpdateHotelDto, SearchHotelDto } from './dto';

@Injectable()
export class HotelsService {
  constructor(
    @InjectRepository(Hotel)
    private readonly hotelRepository: Repository<Hotel>,
    @InjectRepository(CategoryUpgradeRequest)
    private readonly upgradeRepo: Repository<CategoryUpgradeRequest>,
  ) {}

  // ── Create Hotel (verified hotel users only) ──
  async create(userId: string, createHotelDto: CreateHotelDto): Promise<Hotel> {
    const existing = await this.hotelRepository.findOne({
      where: { user_id: userId },
    });
    if (existing) {
      throw new ConflictException('You already have a hotel listed. Update it instead.');
    }

    const slug = createHotelDto.hotel_name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const hotel = this.hotelRepository.create({
      ...createHotelDto,
      user_id: userId,
      slug: `${slug}-${Date.now()}`,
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

    const hotels = await query.orderBy('hotel.star_rating', 'DESC').getMany();
    return hotels.map((h) => {
      const { verification_documents, ...rest } = h as any;
      return rest;
    });
  }

  // ── Discover Hotels (agent dashboard feed) ──
  // Returns curated sections: portal_choice, top_rated, hracc_rated,
  // by_type (houseboats, resorts, camps), recently_added
  async discover(): Promise<{
    portal_choice: Hotel[];
    agents_choice: Hotel[];
    top_rated: Hotel[];
    hracc_rated: Hotel[];
    houseboats: Hotel[];
    resorts_and_camps: Hotel[];
    recently_added: Hotel[];
  }> {
    const base = this.hotelRepository
      .createQueryBuilder('hotel')
      .where('hotel.status = :status', { status: 'active' })
      .select([
        'hotel.id',
        'hotel.hotel_name',
        'hotel.slug',
        'hotel.city',
        'hotel.area',
        'hotel.accommodation_type',
        'hotel.market_category',
        'hotel.hotel_category',
        'hotel.hracc_verified',
        'hotel.platform_score',
        'hotel.platform_category',
        'hotel.is_featured',
        'hotel.agents_choice',
        'hotel.cover_image_url',
        'hotel.images',
        'hotel.description',
        'hotel.star_rating',
        'hotel.total_rooms',
        'hotel.amenities_structured',
        'hotel.created_at',
      ]);

    // Portal choice — admin-featured OR top platform score
    const portal_choice = await base.clone()
      .andWhere(
        '(hotel.is_featured = true OR hotel.platform_score >= :minScore)',
        { minScore: 3.5 },
      )
      .orderBy('hotel.is_featured', 'DESC')
      .addOrderBy('hotel.platform_score', 'DESC')
      .limit(6)
      .getMany();

    // Agents Choice — manually awarded by admin to hotels trusted by agents
    const agents_choice = await base.clone()
      .andWhere('hotel.agents_choice = true')
      .orderBy('hotel.platform_score', 'DESC')
      .limit(6)
      .getMany();

    // Top rated — highest platform score with at least some amenities
    const top_rated = await base.clone()
      .andWhere('hotel.platform_score IS NOT NULL')
      .andWhere('hotel.platform_score > 0')
      .orderBy('hotel.platform_score', 'DESC')
      .limit(8)
      .getMany();

    // HRACC rated — have a declared or verified classification
    const hracc_rated = await base.clone()
      .andWhere('hotel.hotel_category IS NOT NULL')
      .andWhere("hotel.hotel_category != ''")
      .orderBy('hotel.hracc_verified', 'DESC')
      .addOrderBy('hotel.platform_score', 'DESC')
      .limit(8)
      .getMany();

    // Houseboats — Kashmir's most unique accommodation
    const houseboats = await base.clone()
      .andWhere("hotel.accommodation_type = 'houseboat'")
      .orderBy('hotel.platform_score', 'DESC')
      .limit(6)
      .getMany();

    // Resorts & Camps
    const resorts_and_camps = await base.clone()
      .andWhere("hotel.accommodation_type IN (:...types)", {
        types: ['resort', 'camp', 'villa', 'heritage', 'boutique'],
      })
      .orderBy('hotel.platform_score', 'DESC')
      .limit(6)
      .getMany();

    // Recently added — newest listings
    const recently_added = await base.clone()
      .orderBy('hotel.created_at', 'DESC')
      .limit(6)
      .getMany();

    return {
      portal_choice,
      agents_choice,
      top_rated,
      hracc_rated,
      houseboats,
      resorts_and_camps,
      recently_added,
    };
  }

  // ── Get hotel by ID ──
  async findById(id: string): Promise<Hotel> {
    const hotel = await this.hotelRepository.findOne({
      where: { id },
      relations: ['user'],
    });
    if (!hotel) throw new NotFoundException('Hotel not found');
    if (hotel.user) {
      hotel.user = {
        id: hotel.user.id,
        name: hotel.user.name,
        company_name: hotel.user.company_name,
      } as any;
    }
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

    // ═══ Track 1: Market Category — auto-locks on first save ═══
    if (updateDto['market_category'] && updateDto['market_category'] !== '') {
      if (hotel.market_category_locked && updateDto['market_category'] !== hotel.market_category) {
        throw new BadRequestException(
          'Your market category is locked. Submit an upgrade request to change it.',
        );
      }
      if (!hotel.market_category_locked) {
        updateDto['market_category_locked'] = true;
      }
    }

    // ═══ Track 2: HRACC Classification — optional, soft handling ═══
    if (hotel.category_locked && updateDto.hotel_category && updateDto.hotel_category !== hotel.hotel_category) {
      throw new BadRequestException(
        'Your HRACC classification has been verified and locked. Submit an upgrade request to change it.',
      );
    }

    Object.assign(hotel, updateDto);
    return this.hotelRepository.save(hotel);
  }

  // ═══════════════════════════════════════
  // CATEGORY UPGRADE REQUESTS
  // ═══════════════════════════════════════

  async requestCategoryUpgrade(
    hotelId: string,
    userId: string,
    requestedCategory: string,
    reason?: string,
  ): Promise<CategoryUpgradeRequest> {
    const hotel = await this.findById(hotelId);
    if (hotel.user_id !== userId) {
      throw new ForbiddenException('Not your hotel');
    }

    if (!hotel.market_category_locked) {
      throw new BadRequestException('Your category is not locked yet. You can change it directly in your profile.');
    }

    if (requestedCategory === hotel.market_category) {
      throw new BadRequestException('Requested category is the same as current category.');
    }

    const existingPending = await this.upgradeRepo.findOne({
      where: { hotel_id: hotelId, status: UpgradeRequestStatus.PENDING },
    });
    if (existingPending) {
      throw new ConflictException('You already have a pending upgrade request. Please wait for admin review.');
    }

    const request = this.upgradeRepo.create({
      hotel_id: hotelId,
      current_category: hotel.market_category || 'unrated',
      requested_category: requestedCategory,
      platform_score_at_request: hotel.platform_score || null,
      reason: reason || null,
    } as any);

    return this.upgradeRepo.save(request as any);
  }

  async getMyUpgradeRequests(hotelId: string, userId: string): Promise<CategoryUpgradeRequest[]> {
    const hotel = await this.findById(hotelId);
    if (hotel.user_id !== userId) throw new ForbiddenException('Not your hotel');

    return this.upgradeRepo.find({
      where: { hotel_id: hotelId },
      order: { created_at: 'DESC' },
    });
  }

  async listUpgradeRequests(status?: string): Promise<{ count: number; requests: CategoryUpgradeRequest[] }> {
    const where: any = {};
    if (status) where.status = status;

    const requests = await this.upgradeRepo.find({
      where,
      relations: ['hotel'],
      order: { created_at: 'DESC' },
    });

    return { count: requests.length, requests };
  }

  async approveUpgradeRequest(requestId: string, adminId: string, notes?: string): Promise<CategoryUpgradeRequest> {
    const request = await this.upgradeRepo.findOne({
      where: { id: requestId },
      relations: ['hotel'],
    });
    if (!request) throw new NotFoundException('Upgrade request not found');
    if (request.status !== UpgradeRequestStatus.PENDING) {
      throw new BadRequestException('This request has already been reviewed.');
    }

    request.status = UpgradeRequestStatus.APPROVED;
    request.reviewed_by = adminId;
    request.reviewed_at = new Date();
    request.admin_notes = notes || (null as any);
    await this.upgradeRepo.save(request as any);

    const hotel = request.hotel;
    hotel.market_category = request.requested_category;
    hotel.market_category_locked = true;
    await this.hotelRepository.save(hotel);

    return request;
  }

  async rejectUpgradeRequest(requestId: string, adminId: string, notes: string): Promise<CategoryUpgradeRequest> {
    const request = await this.upgradeRepo.findOne({
      where: { id: requestId },
    });
    if (!request) throw new NotFoundException('Upgrade request not found');
    if (request.status !== UpgradeRequestStatus.PENDING) {
      throw new BadRequestException('This request has already been reviewed.');
    }

    request.status = UpgradeRequestStatus.REJECTED;
    request.reviewed_by = adminId;
    request.reviewed_at = new Date();
    request.admin_notes = notes;

    return this.upgradeRepo.save(request);
  }

// ── Admin: Toggle Portal Choice badge ──
async togglePortalChoice(hotelId: string): Promise<Hotel> {
  const hotel = await this.hotelRepository.findOne({ where: { id: hotelId } });
  if (!hotel) throw new NotFoundException('Hotel not found');
  hotel.is_featured = !hotel.is_featured;
  return this.hotelRepository.save(hotel);
}

// ── Admin: Toggle Agents Choice badge ──
async toggleAgentsChoice(hotelId: string): Promise<Hotel> {
  const hotel = await this.hotelRepository.findOne({ where: { id: hotelId } });
  if (!hotel) throw new NotFoundException('Hotel not found');
  hotel.agents_choice = !hotel.agents_choice;
  return this.hotelRepository.save(hotel);
}

  async adminLockCategory(hotelId: string, category: string): Promise<Hotel> {
    const hotel = await this.hotelRepository.findOne({ where: { id: hotelId } });
    if (!hotel) throw new NotFoundException('Hotel not found');

    hotel.hotel_category = category;
    hotel.approved_category = category;
    hotel.category_locked = true;
    hotel.category_approved_at = new Date();

    return this.hotelRepository.save(hotel);
  }

  async findAll(): Promise<Hotel[]> {
    return this.hotelRepository.find({
      order: { created_at: 'DESC' },
    });
  }
}
