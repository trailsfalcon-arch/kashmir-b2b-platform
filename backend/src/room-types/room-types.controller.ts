import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { RoomTypesService } from './room-types.service';
import { CreateRoomTypeDto, UpdateRoomTypeDto } from './dto';
import { JwtAuthGuard, RolesGuard, VerifiedGuard } from '../common/guards';
import { Roles, CurrentUser } from '../common/decorators';
import { UserRole } from '../common/enums';

@Controller('room-types')
export class RoomTypesController {
  constructor(private readonly roomTypesService: RoomTypesService) {}

  // ── Create room type (verified hotel owner) ──
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.HOTEL)
  create(@CurrentUser() user: any, @Body() createDto: CreateRoomTypeDto) {
    return this.roomTypesService.create(user.id, createDto);
  }

  // ── Get my room types (hotel owner) ──
  @Get('my-rooms')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.HOTEL)
  getMyRoomTypes(@CurrentUser() user: any) {
    return this.roomTypesService.findMyRoomTypes(user.id);
  }

  // ── Get room types for a specific hotel (agents) ──
  @Get('hotel/:hotelId')
  @UseGuards(JwtAuthGuard)
  getByHotel(@Param('hotelId', ParseUUIDPipe) hotelId: string) {
    return this.roomTypesService.findByHotelId(hotelId);
  }

  // ── Update room type (verified hotel owner) ──
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.HOTEL)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: any,
    @Body() updateDto: UpdateRoomTypeDto,
  ) {
    return this.roomTypesService.update(id, user.id, updateDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.HOTEL)
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: any) {
    return this.roomTypesService.remove(id, user.id);
  }
}
