import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { HotelsService } from './hotels.service';
import { CreateHotelDto, UpdateHotelDto, SearchHotelDto, RequestCategoryUpgradeDto } from './dto';
import { JwtAuthGuard, RolesGuard, VerifiedGuard } from '../common/guards';
import { Roles, CurrentUser } from '../common/decorators';
import { UserRole } from '../common/enums';

@Controller('hotels')
export class HotelsController {
  constructor(private readonly hotelsService: HotelsService) {}

  // ── Search hotels (agents use this) ──
  @Get('search')
  @UseGuards(JwtAuthGuard)
  search(@Query() searchDto: SearchHotelDto) {
    return this.hotelsService.search(searchDto);
  }

  // ── Discover hotels (agent dashboard feed) ──
  // Returns curated sections: portal_choice, top_rated, hracc_rated,
  // houseboats, resorts_and_camps, recently_added
  @Get('discover')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.AGENT)
  discover() {
    return this.hotelsService.discover();
  }

  // ── Create hotel (verified hotel owners only) ──
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.HOTEL)
  create(@CurrentUser() user: any, @Body() createHotelDto: CreateHotelDto) {
    return this.hotelsService.create(user.id, createHotelDto);
  }

  // ── Get my hotel (hotel owner) ──
  @Get('my-hotel')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.HOTEL)
  getMyHotel(@CurrentUser() user: any) {
    return this.hotelsService.findByUserId(user.id);
  }

  // ── Hotel requests category upgrade ──
  @Post('my-hotel/upgrade-request')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.HOTEL)
  async requestUpgrade(
    @CurrentUser() user: any,
    @Body() dto: RequestCategoryUpgradeDto,
  ) {
    const hotel = await this.hotelsService.findByUserId(user.id);
    return this.hotelsService.requestCategoryUpgrade(hotel.id, user.id, dto.requested_category, dto.reason);
  }

  // ── Hotel views their upgrade requests ──
  @Get('my-hotel/upgrade-requests')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.HOTEL)
  async getMyUpgradeRequests(@CurrentUser() user: any) {
    const hotel = await this.hotelsService.findByUserId(user.id);
    return this.hotelsService.getMyUpgradeRequests(hotel.id, user.id);
  }

  // ── Get hotel by ID ──
  // NOTE: keep this AFTER all named routes (/discover, /search, /my-hotel)
  // to prevent UUID parse errors on named slugs
  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    const hotel = await this.hotelsService.findById(id);
    const { verification_documents, ...publicHotel } = hotel as any;
    return publicHotel;
  }

  // ── Update hotel (verified owner only) ──
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.HOTEL)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: any,
    @Body() updateHotelDto: UpdateHotelDto,
  ) {
    return this.hotelsService.update(id, user.id, updateHotelDto);
  }

  // ── Admin: Toggle Portal Choice badge ──
  @Patch(':id/toggle-featured')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  togglePortalChoice(@Param('id', ParseUUIDPipe) id: string) {
    return this.hotelsService.togglePortalChoice(id);
  }

  // ── Admin: Toggle Agents Choice badge ──
  @Patch(':id/toggle-agents-choice')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  toggleAgentsChoice(@Param('id', ParseUUIDPipe) id: string) {
    return this.hotelsService.toggleAgentsChoice(id);
  }

  // ── Admin: Get all hotels ──
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  findAll() {
    return this.hotelsService.findAll();
  }
}
