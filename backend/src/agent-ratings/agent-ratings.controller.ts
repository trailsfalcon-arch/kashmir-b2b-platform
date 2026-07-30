import {
  Controller, Get, Post, Param, Body, UseGuards, ParseUUIDPipe,
} from '@nestjs/common';
import { AgentRatingsService } from './agent-ratings.service';
import { JwtAuthGuard, RolesGuard } from '../common/guards';
import { Roles, CurrentUser } from '../common/decorators';
import { UserRole } from '../common/enums';

@Controller('agent-ratings')
@UseGuards(JwtAuthGuard)
export class AgentRatingsController {
  constructor(private readonly service: AgentRatingsService) {}

  // ── Hotel submits a rating for an agent ──
  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.HOTEL)
  createRating(
    @CurrentUser() user: any,
    @Body() data: {
      booking_id: string;
      rating_payment: number;
      rating_guest_quality: number;
      rating_communication: number;
      rating_booking_accuracy: number;
      comments?: string;
    },
  ) {
    return this.service.createRating(user.id, data);
  }

  // ── Get trust score for an agent (hotels see this) ──
  @Get('agent/:agentId/trust-score')
  @UseGuards(RolesGuard)
  @Roles(UserRole.HOTEL, UserRole.ADMIN)
  getTrustScore(@Param('agentId', ParseUUIDPipe) agentId: string) {
    return this.service.getAgentTrustScore(agentId);
  }

  // ── Check if a booking has been rated already ──
  @Get('booking/:bookingId/rated')
  @UseGuards(RolesGuard)
  @Roles(UserRole.HOTEL)
  isRated(@Param('bookingId', ParseUUIDPipe) bookingId: string) {
    return this.service.isBookingRated(bookingId);
  }

  // ── Hotel: get all ratings they have given ──
  @Get('my-ratings')
  @UseGuards(RolesGuard)
  @Roles(UserRole.HOTEL)
  getMyRatings(@CurrentUser() user: any) {
    // hotel_id lookup via user_id happens in service
    return this.service.getHotelRatingsGiven(user.id);
  }

  // ── Admin: flagged low-rated agents ──
  @Get('flagged')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  getFlagged() {
    return this.service.getFlaggedAgents();
  }
}
