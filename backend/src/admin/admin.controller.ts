import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Query,
  Body,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { AdminService } from './admin.service';
import { HotelInvitesService } from './hotel-invites.service';
import { InviteHotelDto } from './dto/invite-hotel.dto';
import { SetAgentTierDto, LockCategoryDto, ReasonDto, OptionalNotesDto } from './dto';
import { JwtAuthGuard, RolesGuard } from '../common/guards';
import { Roles, CurrentUser } from '../common/decorators';
import { UserRole } from '../common/enums';
import { AgentType } from '../users/entities/user.entity';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly invitesService: HotelInvitesService,
  ) {}

  // ══════════════════════════════════
  // DASHBOARD
  // ══════════════════════════════════

  @Get('dashboard')
  getDashboardStats() {
    return this.adminService.getDashboardStats();
  }

  @Get('leaderboard/agents')
  getAgentLeaderboard(@Query('limit') limit?: number) {
    return this.adminService.getAgentLeaderboard(limit ? Number(limit) : 10);
  }

  // ══════════════════════════════════
  // AGENT MANAGEMENT
  // ══════════════════════════════════

  @Get('agents')
  listAgents(
    @Query('status') status?: string,
    @Query('agent_type') agentType?: string,
    @Query('search') search?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.adminService.listAgents({
      status,
      agent_type: agentType,
      search,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get('agents/:id')
  getAgentDetail(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.getAgentDetail(id);
  }

  @Patch('agents/:id/approve')
  approveAgent(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto?: OptionalNotesDto,
  ) {
    return this.adminService.approveAgent(id, dto?.notes);
  }

  @Patch('agents/:id/reject')
  rejectAgent(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReasonDto,
  ) {
    return this.adminService.rejectAgent(id, dto.reason);
  }

  @Patch('agents/:id/tier')
  setAgentTier(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetAgentTierDto,
  ) {
    return this.adminService.setAgentTier(id, dto.agent_type);
  }

  @Patch('agents/:id/toggle-active')
  toggleAgentActive(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.toggleAgentActive(id);
  }

  // ══════════════════════════════════
  // HOTEL MANAGEMENT (properties)
  // ══════════════════════════════════

  @Get('hotels')
  listHotels(
    @Query('status') status?: string,
    @Query('city') city?: string,
    @Query('search') search?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.adminService.listHotels({
      status,
      city,
      search,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get('hotels/:id')
  getHotelDetail(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.getHotelDetail(id);
  }

  @Patch('hotels/:id/toggle-status')
  toggleHotelStatus(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.toggleHotelStatus(id);
  }

  @Patch('hotels/:id/lock-category')
  lockHotelCategory(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: LockCategoryDto,
  ) {
    return this.adminService.lockHotelCategory(id, dto.category);
  }

  @Patch('hotels/:id/toggle-featured')
  togglePortalChoice(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.togglePortalChoice(id);
  }

  @Patch('hotels/:id/toggle-agents-choice')
  toggleAgentsChoice(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.toggleAgentsChoice(id);
  }

  // ══════════════════════════════════
  // HOTEL USER MANAGEMENT (signups)
  // ══════════════════════════════════

  @Get('hotel-users')
  listHotelUsers(
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    return this.adminService.listHotelUsers({ status, search });
  }

  @Patch('hotel-users/:id/approve')
  approveHotelUser(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto?: OptionalNotesDto,
  ) {
    return this.adminService.approveHotelUser(id, dto?.notes);
  }

  @Patch('hotel-users/:id/reject')
  rejectHotelUser(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReasonDto,
  ) {
    return this.adminService.rejectHotelUser(id, dto.reason);
  }

  // ══════════════════════════════════
  // CATEGORY UPGRADE REQUESTS
  // ══════════════════════════════════

  @Get('upgrade-requests')
  listUpgradeRequests(@Query('status') status?: string) {
    return this.adminService.listUpgradeRequests(status);
  }

  @Patch('upgrade-requests/:id/approve')
  approveUpgradeRequest(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: any,
    @Body() dto?: OptionalNotesDto,
  ) {
    return this.adminService.approveUpgradeRequest(id, user.id, dto?.notes);
  }

  @Patch('upgrade-requests/:id/reject')
  rejectUpgradeRequest(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: any,
    @Body() dto: ReasonDto,
  ) {
    return this.adminService.rejectUpgradeRequest(id, user.id, dto.reason);
  }

  // ══════════════════════════════════
  // HOTEL INVITES (direct onboarding)
  // ══════════════════════════════════

  @Post('invites')
  inviteHotel(@CurrentUser() user: any, @Body() dto: InviteHotelDto) {
    return this.invitesService.invite(user.id, dto);
  }

  @Get('invites')
  listInvites(@Query('status') status?: 'pending' | 'accepted') {
    return this.invitesService.list(status);
  }

  @Post('invites/:userId/resend')
  resendInvite(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.invitesService.resend(userId);
  }

  @Patch('invites/:userId/revoke')
  revokeInvite(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.invitesService.revoke(userId);
  }

  // ══════════════════════════════════
  // BOOKINGS
  // ══════════════════════════════════

  @Get('bookings')
  listBookings(
    @Query('status') status?: string,
    @Query('limit') limit?: number,
  ) {
    return this.adminService.listBookings({ status, limit });
  }
}
