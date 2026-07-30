import {
  Injectable, NotFoundException, BadRequestException,
  ConflictException, ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AgentRating } from './entities/agent-rating.entity';
import { Booking } from '../bookings/entities/booking.entity';
import { Hotel } from '../hotels/entities/hotel.entity';

@Injectable()
export class AgentRatingsService {
  constructor(
    @InjectRepository(AgentRating)
    private readonly ratingRepo: Repository<AgentRating>,
    @InjectRepository(Booking)
    private readonly bookingRepo: Repository<Booking>,
    @InjectRepository(Hotel)
    private readonly hotelRepo: Repository<Hotel>,
  ) {}

  // ── Hotel rates an agent after booking completion ──
  async createRating(hotelUserId: string, data: {
    booking_id: string;
    rating_payment: number;
    rating_guest_quality: number;
    rating_communication: number;
    rating_booking_accuracy: number;
    comments?: string;
  }): Promise<AgentRating> {
    const booking = await this.bookingRepo.findOne({
      where: { id: data.booking_id },
      relations: ['hotel'],
    });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.hotel.user_id !== hotelUserId) throw new ForbiddenException('Not your hotel');
    if (booking.status !== 'completed') {
      throw new BadRequestException('You can only rate agents for completed bookings');
    }

    // One rating per booking
    const existing = await this.ratingRepo.findOne({ where: { booking_id: data.booking_id } });
    if (existing) throw new ConflictException('You have already rated this agent for this booking');

    // Validate ratings 1-5
    const vals = [data.rating_payment, data.rating_guest_quality, data.rating_communication, data.rating_booking_accuracy];
    for (const v of vals) {
      if (!v || v < 1 || v > 5) throw new BadRequestException('All ratings must be between 1 and 5');
    }

    const overall = Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100) / 100;
    const flagged = overall < 2.5;

    const rating = this.ratingRepo.create({
      booking_id: data.booking_id,
      hotel_id: booking.hotel_id,
      agent_id: booking.agent_id,
      rating_payment: data.rating_payment,
      rating_guest_quality: data.rating_guest_quality,
      rating_communication: data.rating_communication,
      rating_booking_accuracy: data.rating_booking_accuracy,
      rating_overall: overall,
      comments: data.comments || null,
      flagged,
    } as any);

    return this.ratingRepo.save(rating as any);
  }

  // ── Get Agent Trust Score (visible to hotels when viewing agent) ──
  async getAgentTrustScore(agentId: string): Promise<{
    agent_id: string;
    total_ratings: number;
    avg_overall: number;
    avg_payment: number;
    avg_guest_quality: number;
    avg_communication: number;
    avg_booking_accuracy: number;
    trust_level: 'unrated' | 'low' | 'moderate' | 'trusted' | 'highly_trusted';
    recent_comments: string[];
  }> {
    const ratings = await this.ratingRepo.find({
      where: { agent_id: agentId },
      order: { created_at: 'DESC' },
    });

    if (ratings.length === 0) {
      return {
        agent_id: agentId,
        total_ratings: 0,
        avg_overall: 0,
        avg_payment: 0,
        avg_guest_quality: 0,
        avg_communication: 0,
        avg_booking_accuracy: 0,
        trust_level: 'unrated',
        recent_comments: [],
      };
    }

    const avg = (field: keyof AgentRating) =>
      Math.round((ratings.reduce((s, r) => s + Number(r[field] || 0), 0) / ratings.length) * 10) / 10;

    const avgOverall = avg('rating_overall');

    const trustLevel =
      ratings.length < 3              ? 'unrated' :
      avgOverall >= 4.5               ? 'highly_trusted' :
      avgOverall >= 3.8               ? 'trusted' :
      avgOverall >= 2.8               ? 'moderate' : 'low';

    const recentComments = ratings
      .filter(r => r.comments)
      .slice(0, 3)
      .map(r => r.comments as string);

    return {
      agent_id: agentId,
      total_ratings: ratings.length,
      avg_overall: avgOverall,
      avg_payment: avg('rating_payment'),
      avg_guest_quality: avg('rating_guest_quality'),
      avg_communication: avg('rating_communication'),
      avg_booking_accuracy: avg('rating_booking_accuracy'),
      trust_level: trustLevel,
      recent_comments: recentComments,
    };
  }

  // ── Check if hotel has already rated a booking ──
  async isBookingRated(bookingId: string): Promise<boolean> {
    const r = await this.ratingRepo.findOne({ where: { booking_id: bookingId } });
    return !!r;
  }

  // ── Get ratings given by a hotel (pass hotel user_id) ──
  async getHotelRatingsGiven(hotelUserId: string): Promise<AgentRating[]> {
    const hotel = await this.hotelRepo.findOne({ where: { user_id: hotelUserId } });
    if (!hotel) return [];
    return this.ratingRepo.find({
      where: { hotel_id: hotel.id },
      order: { created_at: 'DESC' },
    });
  }

  // ── Admin: get flagged low-rated agents ──
  async getFlaggedAgents(): Promise<AgentRating[]> {
    return this.ratingRepo.find({
      where: { flagged: true },
      order: { created_at: 'DESC' },
    });
  }
}
