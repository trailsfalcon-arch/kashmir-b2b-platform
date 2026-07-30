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
import { JwtAuthGuard, RolesGuard } from '../common/guards';
import { Roles, CurrentUser } from '../common/decorators';
import { UserRole } from '../common/enums';
import { AgentType } from '../users/entities/user.entity';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  // ══════════════════════════════════
  // DASHBOARD
  // ══════════════════════════════════

  @Get('dashboard')
  getDashboardStats() {
    return this.adminService.getDashboardStats();
  }

  // ══════════════════════════════════
  // AGENT MANAGEMENT
  // ══════════════════════════════════

  @Get('agents')
  listAgents(
    @Query('status') status?: string,
    @Query('agent_type') agentType?: string,
    @Query('search') search?: string,
  ) {
    return this.adminService.listAgents({ status, agent_type: agentType, search });
  }

  @Get('agents/:id')
  getAgentDetail(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.getAgentDetail(id);
  }

  @Patch('agents/:id/approve')
  approveAgent(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('notes') notes?: string,
  ) {
    return this.adminService.approveAgent(id, notes);
  }

  @Patch('agents/:id/reject')
  rejectAgent(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('reason') reason: string,
  ) {
    return this.adminService.rejectAgent(id, reason);
  }

  @Patch('agents/:id/tier')
  setAgentTier(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('agent_type') agentType: AgentType,
  ) {
    return this.adminService.setAgentTier(id, agentType);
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
  ) {
    return this.adminService.listHotels({ status, city, search });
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
    @Body('category') category: string,
  ) {
    return this.adminService.lockHotelCategory(id, category);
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
  approveHotelUser(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.approveHotelUser(id);
  }

  @Patch('hotel-users/:id/reject')
  rejectHotelUser(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('reason') reason: string,
  ) {
    return this.adminService.rejectHotelUser(id, reason);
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
    @Body('notes') notes?: string,
  ) {
    return this.adminService.approveUpgradeRequest(id, user.id, notes);
  }

  @Patch('upgrade-requests/:id/reject')
  rejectUpgradeRequest(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: any,
    @Body('notes') notes: string,
  ) {
    return this.adminService.rejectUpgradeRequest(id, user.id, notes);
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
