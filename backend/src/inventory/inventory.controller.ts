import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UseGuards,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { SetInventoryDto } from './dto';
import { SearchService } from '../search/search.service';
import { SearchAvailabilityDto } from '../search/dto';
import { JwtAuthGuard, RolesGuard, VerifiedGuard } from '../common/guards';
import { Roles, CurrentUser } from '../common/decorators';
import { UserRole } from '../common/enums';

@Controller('inventory')
export class InventoryController {
  constructor(
    private readonly inventoryService: InventoryService,
    private readonly searchService: SearchService,
  ) {}

  // ── Set inventory for date range (verified hotel owner) ──
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.HOTEL)
  setInventory(@CurrentUser() user: any, @Body() setDto: SetInventoryDto) {
    return this.inventoryService.setInventory(user.id, setDto);
  }

  // ── Calendar view — get inventory for a room type + date range (hotel owner) ──
  @Get('calendar')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.HOTEL)
  getCalendar(
    @CurrentUser() user: any,
    @Query('room_type_id') roomTypeId: string,
    @Query('start_date') startDate: string,
    @Query('end_date') endDate: string,
  ) {
    return this.inventoryService.getInventory(user.id, roomTypeId, startDate, endDate);
  }

  // ── Get my inventory (hotel owner) ──
  @Get('my-inventory/:roomTypeId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.HOTEL)
  getMyInventory(
    @CurrentUser() user: any,
    @Param('roomTypeId', ParseUUIDPipe) roomTypeId: string,
    @Query('start_date') startDate: string,
    @Query('end_date') endDate: string,
  ) {
    return this.inventoryService.getInventory(user.id, roomTypeId, startDate, endDate);
  }

  // ── Check availability (agents search) ──
  // Delegates to SearchService so there is a single availability and pricing
  // engine. The URL and response shape are unchanged for the agent SearchPage;
  // guards now match /search/availability, which this is a projection of.
  @Get('availability')
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.AGENT)
  checkAvailability(
    @CurrentUser() user: any,
    @Query() query: SearchAvailabilityDto,
  ) {
    return this.searchService.searchAvailabilityFlat(user.id, query);
  }
}
