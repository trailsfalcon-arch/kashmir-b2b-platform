import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { BookingsService } from './bookings.service';
import {
  CreateBookingDto,
  HotelConfirmBookingDto,
  CancelBookingDto,
} from './dto';
import { JwtAuthGuard, RolesGuard, VerifiedGuard } from '../common/guards';
import { Roles, CurrentUser } from '../common/decorators';
import { UserRole } from '../common/enums';

@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  // Agent: Hold rooms
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.AGENT)
  createBooking(@CurrentUser() user: any, @Body() dto: CreateBookingDto) {
    return this.bookingsService.holdAndCreateBooking(user.id, dto);
  }

  // Agent: Confirm (held → pending)
  @Patch(':id/confirm')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.AGENT)
  confirmByAgent(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: any) {
    return this.bookingsService.confirmByAgent(id, user.id);
  }

  // Agent: Release hold
  @Delete(':id/hold')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.AGENT)
  releaseHold(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: any) {
    return this.bookingsService.releaseHold(id, user.id);
  }

  // Agent: My bookings
  @Get('my-bookings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.AGENT)
  getMyBookings(@CurrentUser() user: any, @Query('status') status?: string) {
    return this.bookingsService.getAgentBookings(user.id, status);
  }

  // Hotel: View incoming bookings
  @Get('hotel-bookings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.HOTEL)
  getHotelBookings(@CurrentUser() user: any, @Query('status') status?: string) {
    return this.bookingsService.getHotelBookings(user.id, status);
  }

  // Hotel: Confirm with optional spot discount
  @Patch(':id/hotel-confirm')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.HOTEL)
  confirmByHotel(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: any,
    @Body() dto: HotelConfirmBookingDto,
  ) {
    return this.bookingsService.confirmByHotel(id, user.id, dto);
  }

  // Hotel: Check-in
  @Patch(':id/check-in')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.HOTEL)
  markCheckIn(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: any) {
    return this.bookingsService.markCheckIn(id, user.id);
  }

  // Hotel: Check-out
  @Patch(':id/check-out')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.HOTEL)
  markCheckOut(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: any) {
    return this.bookingsService.markCheckOut(id, user.id);
  }

  @Patch(':id/no-show')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.HOTEL)
  markNoShow(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: any) {
    return this.bookingsService.markNoShow(id, user.id);
  }

  // Cancel (agent, hotel, or admin)
  @Patch(':id/cancel')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.AGENT, UserRole.HOTEL, UserRole.ADMIN)
  cancelBooking(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: any,
    @Body() dto: CancelBookingDto,
  ) {
    return this.bookingsService.cancelBooking(id, user.id, user.role, dto);
  }

  // Lookup by reference (own bookings only, unless admin)
  @Get('ref/:ref')
  @UseGuards(JwtAuthGuard)
  getByRef(@Param('ref') ref: string, @CurrentUser() user: any) {
    return this.bookingsService.getBookingByRef(ref, user.id, user.role);
  }

  // View booking details (own bookings only, unless admin)
  @Get(':id')
  @UseGuards(JwtAuthGuard)
  getBooking(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: any) {
    return this.bookingsService.getBookingById(id, user.id, user.role);
  }

  // Admin: All bookings
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  getAllBookings(@Query('status') status?: string) {
    return this.bookingsService.getAllBookings(status);
  }

  // Admin: Expire stale holds
  @Post('system/expire-holds')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  expireHolds() {
    return this.bookingsService.expireHolds();
  }
}
