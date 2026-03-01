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
import { CreateHotelDto, UpdateHotelDto, SearchHotelDto } from './dto';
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

  // ── Get hotel by ID ──
  @Get(':id')
  @UseGuards(JwtAuthGuard)
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.hotelsService.findById(id);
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

  // ── Admin: Get all hotels ──
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  findAll() {
    return this.hotelsService.findAll();
  }
}
