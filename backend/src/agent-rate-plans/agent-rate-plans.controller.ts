import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { AgentRatePlansService } from './agent-rate-plans.service';
import { CreateRatePlanDto, UpdateRatePlanDto } from './dto';
import { JwtAuthGuard, RolesGuard, VerifiedGuard } from '../common/guards';
import { Roles, CurrentUser } from '../common/decorators';
import { UserRole } from '../common/enums';

@Controller('rate-plans')
export class AgentRatePlansController {
  constructor(private readonly ratePlanService: AgentRatePlansService) {}

  // ── Hotel: Create rate plan for an agent ──
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.HOTEL)
  create(@CurrentUser() user: any, @Body() dto: CreateRatePlanDto) {
    return this.ratePlanService.create(user.id, dto);
  }

  // ── Hotel: View all my rate plans ──
  @Get('my-rate-plans')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.HOTEL)
  getMyRatePlans(@CurrentUser() user: any) {
    return this.ratePlanService.getHotelRatePlans(user.id);
  }

  // ── Hotel: View rate plans for specific agent ──
  @Get('my-rate-plans/agent/:agentId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.HOTEL)
  getRatePlansForAgent(
    @CurrentUser() user: any,
    @Param('agentId', ParseUUIDPipe) agentId: string,
  ) {
    return this.ratePlanService.getHotelRatePlansForAgent(user.id, agentId);
  }

  // ── Hotel: Update rate plan ──
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.HOTEL)
  update(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRatePlanDto,
  ) {
    return this.ratePlanService.update(user.id, id, dto);
  }

  // ── Hotel: Delete rate plan ──
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.HOTEL)
  remove(@CurrentUser() user: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.ratePlanService.remove(user.id, id);
  }

  // ── Agent: View my rate plans (what hotels offer me) ──
  @Get('my-rates')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.AGENT)
  getMyRates(@CurrentUser() user: any) {
    return this.ratePlanService.getAgentRatePlans(user.id);
  }
}
