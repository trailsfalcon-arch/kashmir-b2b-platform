import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ReviewsService } from './reviews.service';
import { JwtAuthGuard, RolesGuard } from '../common/guards';
import { Roles, CurrentUser } from '../common/decorators';
import { UserRole } from '../common/enums';

@Controller('reviews')
@UseGuards(JwtAuthGuard)
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  // ── Agent submits review ──
  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.AGENT)
  createReview(
    @CurrentUser() user: any,
    @Body() data: {
      booking_id: string;
      rating_overall: number;
      rating_cleanliness: number;
      rating_service: number;
      rating_amenity_accuracy: number;
      rating_value: number;
      rating_location: number;
      confirmed_amenities?: string[];
      missing_amenities?: string[];
      comments?: string;
    },
  ) {
    return this.reviewsService.createReview(user.id, data);
  }

  // ── Agent: pending reviews (completed bookings not yet reviewed) ──
  @Get('pending')
  @UseGuards(RolesGuard)
  @Roles(UserRole.AGENT)
  getPendingReviews(@CurrentUser() user: any) {
    return this.reviewsService.getPendingReviews(user.id);
  }

  // ── Agent: my reviews ──
  @Get('my-reviews')
  @UseGuards(RolesGuard)
  @Roles(UserRole.AGENT)
  getMyReviews(@CurrentUser() user: any) {
    return this.reviewsService.getAgentReviews(user.id);
  }

  // ── Check if booking is reviewed ──
  @Get('booking/:bookingId')
  checkBookingReviewed(@Param('bookingId', ParseUUIDPipe) bookingId: string) {
    return this.reviewsService.isBookingReviewed(bookingId);
  }

  // ── Get hotel reviews (anyone logged in) ──
  @Get('hotel/:hotelId')
  getHotelReviews(@Param('hotelId', ParseUUIDPipe) hotelId: string) {
    return this.reviewsService.getHotelReviews(hotelId);
  }

  // ── Hotel verification status ──
  @Get('hotel/:hotelId/verification')
  getVerificationStatus(@Param('hotelId', ParseUUIDPipe) hotelId: string) {
    return this.reviewsService.getHotelVerificationStatus(hotelId);
  }

  // ── Admin: flagged reviews ──
  @Get('flagged')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  getFlaggedReviews() {
    return this.reviewsService.getFlaggedReviews();
  }
}
