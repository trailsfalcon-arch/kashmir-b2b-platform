import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { JwtAuthGuard, RolesGuard } from '../common/guards';
import { Roles, CurrentUser } from '../common/decorators';
import { UserRole } from '../common/enums';

@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.HOTEL)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('dashboard-summary')
  getDashboardSummary(@CurrentUser() user: any) {
    return this.reportsService.getDashboardSummary(user.id);
  }

  @Get('occupancy')
  getOccupancy(
    @CurrentUser() user: any,
    @Query('start_date') startDate: string,
    @Query('end_date') endDate: string,
  ) {
    return this.reportsService.getOccupancyData(user.id, startDate, endDate);
  }

  @Get('revenue')
  getRevenue(
    @CurrentUser() user: any,
    @Query('period') period: string = 'monthly',
    @Query('months') months: string = '6',
  ) {
    return this.reportsService.getRevenueData(user.id, period, parseInt(months, 10) || 6);
  }

  @Get('top-agents')
  getTopAgents(
    @CurrentUser() user: any,
    @Query('sort_by') sortBy: string = 'revenue',
    @Query('limit') limit: string = '10',
  ) {
    return this.reportsService.getTopAgents(user.id, sortBy, parseInt(limit, 10) || 10);
  }

  @Get('room-type-performance')
  getRoomTypePerformance(@CurrentUser() user: any) {
    return this.reportsService.getRoomTypePerformance(user.id);
  }

  @Get('cancellations')
  getCancellations(@CurrentUser() user: any) {
    return this.reportsService.getCancellationData(user.id);
  }
}
