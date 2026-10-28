import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HotelReview } from './entities/hotel-review.entity';
import { Booking } from '../bookings/entities/booking.entity';
import { Hotel } from '../hotels/entities/hotel.entity';
import { User } from '../users/entities/user.entity';
import { UserRole } from '../common/enums';
import { NotificationType } from '../notifications/entities/notification.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateReviewDto } from './dto';

@Injectable()
export class ReviewsService {
  private readonly logger = new Logger(ReviewsService.name);

  constructor(
    @InjectRepository(HotelReview)
    private readonly reviewRepo: Repository<HotelReview>,
    @InjectRepository(Booking)
    private readonly bookingRepo: Repository<Booking>,
    @InjectRepository(Hotel)
    private readonly hotelRepo: Repository<Hotel>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly notifService: NotificationsService,
  ) {}

  // ── Agent submits a review after booking completion ──
  async createReview(agentId: string, data: CreateReviewDto): Promise<HotelReview> {
    // Verify booking exists, belongs to agent, and is completed
    const booking = await this.bookingRepo.findOne({
      where: { id: data.booking_id },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.agent_id !== agentId) throw new ForbiddenException('Not your booking');
    if (booking.status !== 'completed') {
      throw new BadRequestException('You can only review completed bookings');
    }

    // Check if already reviewed
    const existing = await this.reviewRepo.findOne({
      where: { booking_id: data.booking_id },
    });
    if (existing) throw new ConflictException('You have already reviewed this booking');

    // Auto-flag if amenity accuracy is very low
    const shouldFlag = data.rating_amenity_accuracy <= 2 ||
      (data.missing_amenities && data.missing_amenities.length >= 5);

    const review = this.reviewRepo.create({
      hotel_id: booking.hotel_id,
      agent_id: agentId,
      booking_id: data.booking_id,
      rating_overall: data.rating_overall,
      rating_cleanliness: data.rating_cleanliness,
      rating_service: data.rating_service,
      rating_amenity_accuracy: data.rating_amenity_accuracy,
      rating_value: data.rating_value,
      rating_location: data.rating_location,
      confirmed_amenities: data.confirmed_amenities || null,
      missing_amenities: data.missing_amenities || null,
      comments: data.comments || null,
      flagged: shouldFlag,
      flag_reason: shouldFlag
        ? `Low amenity accuracy (${data.rating_amenity_accuracy}/5)${data.missing_amenities?.length ? `, ${data.missing_amenities.length} missing amenities reported` : ''}`
        : null,
    } as any);

    const saved = await this.reviewRepo.save(review as any);

    // Update hotel aggregate scores
    await this.updateHotelAggregates(booking.hotel_id);

    // Notify admin if flagged
    if (shouldFlag) {
      try {
        const admins = await this.userRepo.find({ where: { role: UserRole.ADMIN } });
        for (const admin of admins) {
          await this.notifService.create({
            userId: admin.id,
            type: NotificationType.BOOKING_CANCELLED,
            title: 'Hotel Review Flagged',
            message: `Review for hotel ${booking.hotel_id} was auto-flagged: amenity accuracy ${data.rating_amenity_accuracy}/5.`,
            metadata: { hotel_id: booking.hotel_id, booking_id: data.booking_id },
          });
        }
      } catch (e) {
        this.logger.error(`Failed to notify admin of flagged review: ${(e as Error).message}`);
      }
    }

    return saved;
  }

  // ── Get reviews for a hotel ──
  async getHotelReviews(hotelId: string): Promise<{ reviews: HotelReview[]; aggregate: any }> {
    const reviews = await this.reviewRepo.find({
      where: { hotel_id: hotelId },
      order: { created_at: 'DESC' },
    });

    const aggregate = this.calculateAggregate(reviews);

    return { reviews, aggregate };
  }

  // ── Get reviews by an agent ──
  async getAgentReviews(agentId: string): Promise<HotelReview[]> {
    return this.reviewRepo.find({
      where: { agent_id: agentId },
      relations: ['hotel'],
      order: { created_at: 'DESC' },
    });
  }

  // ── Check if a booking has been reviewed ──
  async isBookingReviewed(bookingId: string): Promise<boolean> {
    const review = await this.reviewRepo.findOne({ where: { booking_id: bookingId } });
    return !!review;
  }

  // ── Get pending reviews for an agent (completed bookings not yet reviewed) ──
  async getPendingReviews(agentId: string): Promise<any[]> {
    const completedBookings = await this.bookingRepo
      .createQueryBuilder('b')
      .leftJoinAndSelect('b.hotel', 'hotel')
      .leftJoinAndSelect('b.room_type', 'rt')
      .where('b.agent_id = :agentId', { agentId })
      .andWhere("b.status IN ('completed', 'confirmed')")
      .orderBy('b.created_at', 'DESC')
      .getMany();

    const reviewedBookingIds = await this.reviewRepo
      .createQueryBuilder('r')
      .select('r.booking_id')
      .where('r.agent_id = :agentId', { agentId })
      .getRawMany();

    const reviewedIds = new Set(reviewedBookingIds.map(r => r.r_booking_id));

    return completedBookings.filter(b => !reviewedIds.has(b.id));
  }

  // ── Admin: Get flagged reviews ──
  async getFlaggedReviews(): Promise<HotelReview[]> {
    return this.reviewRepo.find({
      where: { flagged: true },
      relations: ['hotel'],
      order: { created_at: 'DESC' },
    });
  }

  // ── Admin: Get hotel verification status ──
  async getHotelVerificationStatus(hotelId: string): Promise<{
    total_reviews: number;
    avg_amenity_accuracy: number;
    is_verified: boolean;
    flagged_count: number;
  }> {
    const reviews = await this.reviewRepo.find({ where: { hotel_id: hotelId } });
    
    if (reviews.length === 0) {
      return { total_reviews: 0, avg_amenity_accuracy: 0, is_verified: false, flagged_count: 0 };
    }

    const avgAccuracy = reviews.reduce((sum, r) => sum + r.rating_amenity_accuracy, 0) / reviews.length;
    const flaggedCount = reviews.filter(r => r.flagged).length;

    return {
      total_reviews: reviews.length,
      avg_amenity_accuracy: Math.round(avgAccuracy * 10) / 10,
      is_verified: reviews.length >= 5 && avgAccuracy >= 3.5,
      flagged_count: flaggedCount,
    };
  }

  // ── Internal: Calculate aggregate scores ──
  private calculateAggregate(reviews: HotelReview[]) {
    if (reviews.length === 0) {
      return { count: 0, avg_overall: 0, avg_cleanliness: 0, avg_service: 0, avg_amenity_accuracy: 0, avg_value: 0, avg_location: 0 };
    }

    const avg = (field: string) => {
      const sum = reviews.reduce((s, r) => s + (r[field] || 0), 0);
      return Math.round((sum / reviews.length) * 10) / 10;
    };

    return {
      count: reviews.length,
      avg_overall: avg('rating_overall'),
      avg_cleanliness: avg('rating_cleanliness'),
      avg_service: avg('rating_service'),
      avg_amenity_accuracy: avg('rating_amenity_accuracy'),
      avg_value: avg('rating_value'),
      avg_location: avg('rating_location'),
    };
  }

  // ── Internal: Update hotel aggregate fields ──
  private async updateHotelAggregates(hotelId: string): Promise<void> {
    const reviews = await this.reviewRepo.find({ where: { hotel_id: hotelId } });
    const hotel = await this.hotelRepo.findOne({ where: { id: hotelId } });
    if (!hotel) return;

    if (reviews.length === 0) return;

    const avgOverall = reviews.reduce((s, r) => s + r.rating_overall, 0) / reviews.length;
    const avgCleanliness = reviews.reduce((s, r) => s + r.rating_cleanliness, 0) / reviews.length;
    const avgService = reviews.reduce((s, r) => s + r.rating_service, 0) / reviews.length;
    const avgAccuracy = reviews.reduce((s, r) => s + r.rating_amenity_accuracy, 0) / reviews.length;
    const avgValue = reviews.reduce((s, r) => s + r.rating_value, 0) / reviews.length;
    const avgLocation = reviews.reduce((s, r) => s + r.rating_location, 0) / reviews.length;
    const isVerified = reviews.length >= 5 && avgAccuracy >= 3.5;

    // Weighted platform score on a 0.0 - 5.0 scale
    const verificationBonus = (hotel.hracc_verified ? 0.3 : 0) + (hotel.geo_verified ? 0.2 : 0);
    const rawScore = (
      (avgOverall * 0.40) +
      (avgAccuracy * 0.25) +
      (((avgCleanliness + avgService) / 2) * 0.15) +
      (((avgValue + avgLocation) / 2) * 0.10) +
      verificationBonus
    );

    const platformScore = Math.min(5.0, Math.round(rawScore * 10) / 10);

    const breakdown = {
      overall: Math.round(avgOverall * 10) / 10,
      amenity_accuracy: Math.round(avgAccuracy * 10) / 10,
      cleanliness: Math.round(avgCleanliness * 10) / 10,
      service: Math.round(avgService * 10) / 10,
      value: Math.round(avgValue * 10) / 10,
      location: Math.round(avgLocation * 10) / 10,
      verification_bonus: verificationBonus,
    };

    // Update hotel entity with aggregate data and computed platform score
    await this.hotelRepo.update(hotelId, {
      star_rating_verified: isVerified,
      platform_score: platformScore,
      platform_score_breakdown: breakdown,
    } as any);
  }
}
