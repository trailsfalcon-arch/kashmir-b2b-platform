import {
  Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards, ParseUUIDPipe,
} from '@nestjs/common';
import { TransportService } from './transport.service';
import { JwtAuthGuard, RolesGuard, VerifiedGuard } from '../common/guards';
import { Roles, CurrentUser } from '../common/decorators';
import { UserRole, TransportBookingStatus } from '../common/enums';
import {
  CreateVehicleDto, UpdateVehicleDto, UpdateAvailabilityDto,
  CreateRouteDto, UpdateRouteDto, SearchTransportDto,
  CreateTransportBookingDto, AcceptTransportBookingDto, ReasonDto,
} from './dto';

@Controller('transport')
export class TransportController {
  constructor(private readonly transportService: TransportService) {}

  // ═══════════ TRANSPORTER: fleet ═══════════

  @Post('vehicles')
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.TRANSPORTER)
  createVehicle(@CurrentUser() user: any, @Body() dto: CreateVehicleDto) {
    return this.transportService.createVehicle(user.id, dto);
  }

  @Get('vehicles/mine')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TRANSPORTER)
  myVehicles(@CurrentUser() user: any) {
    return this.transportService.myVehicles(user.id);
  }

  @Patch('vehicles/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.TRANSPORTER)
  updateVehicle(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateVehicleDto,
  ) {
    return this.transportService.updateVehicle(user.id, id, dto);
  }

  /** The daily availability toggle. */
  @Patch('vehicles/:id/availability')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TRANSPORTER)
  setAvailability(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAvailabilityDto,
  ) {
    return this.transportService.setAvailability(user.id, id, dto);
  }

  @Delete('vehicles/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TRANSPORTER)
  removeVehicle(@CurrentUser() user: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.transportService.removeVehicle(user.id, id);
  }

  // ═══════════ TRANSPORTER: route rate cards ═══════════

  @Post('routes')
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.TRANSPORTER)
  createRoute(@CurrentUser() user: any, @Body() dto: CreateRouteDto) {
    return this.transportService.createRoute(user.id, dto);
  }

  @Get('routes/mine')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TRANSPORTER)
  myRoutes(@CurrentUser() user: any) {
    return this.transportService.myRoutes(user.id);
  }

  @Patch('routes/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.TRANSPORTER)
  updateRoute(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRouteDto,
  ) {
    return this.transportService.updateRoute(user.id, id, dto);
  }

  @Delete('routes/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TRANSPORTER)
  removeRoute(@CurrentUser() user: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.transportService.removeRoute(user.id, id);
  }

  // ═══════════ AGENT ═══════════

  @Get('search')
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.AGENT)
  search(@Query() dto: SearchTransportDto) {
    return this.transportService.search(dto);
  }

  @Post('bookings')
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.AGENT)
  requestVehicle(@CurrentUser() user: any, @Body() dto: CreateTransportBookingDto) {
    return this.transportService.requestVehicle(user.id, dto);
  }

  @Get('bookings/mine')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.AGENT)
  agentBookings(@CurrentUser() user: any, @Query('status') status?: TransportBookingStatus) {
    return this.transportService.agentBookings(user.id, status);
  }

  // ═══════════ TRANSPORTER: incoming work ═══════════

  @Get('bookings/incoming')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TRANSPORTER)
  incoming(@CurrentUser() user: any, @Query('status') status?: TransportBookingStatus) {
    return this.transportService.transporterBookings(user.id, status);
  }

  @Patch('bookings/:id/accept')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TRANSPORTER)
  accept(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AcceptTransportBookingDto,
  ) {
    return this.transportService.accept(user.id, id, dto);
  }

  @Patch('bookings/:id/decline')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TRANSPORTER)
  decline(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReasonDto,
  ) {
    return this.transportService.decline(user.id, id, dto.reason);
  }

  @Patch('bookings/:id/complete')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TRANSPORTER)
  complete(@CurrentUser() user: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.transportService.complete(user.id, id);
  }

  // Either side, or admin
  @Patch('bookings/:id/cancel')
  @UseGuards(JwtAuthGuard)
  cancel(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReasonDto,
  ) {
    return this.transportService.cancel(user.id, user.role, id, dto.reason);
  }
}
