import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { RoomTypeRatesService } from './room-type-rates.service';
import { CreateRateCardDto, UpdateRateCardDto, BulkCreateRatesDto } from './dto';
import { JwtAuthGuard, RolesGuard, VerifiedGuard } from '../common/guards';
import { Roles, CurrentUser } from '../common/decorators';
import { UserRole } from '../common/enums';
import { RateType } from './entities/room-type-rate.entity';

@Controller('room-type-rates')
export class RoomTypeRatesController {
  constructor(private readonly rateService: RoomTypeRatesService) {}

  // Hotel: Create single rate card entry
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.HOTEL)
  create(@CurrentUser() user: any, @Body() dto: CreateRateCardDto) {
    return this.rateService.create(user.id, dto);
  }

  // Hotel: Bulk create/update rate cards (all meal plans at once)
  @Post('bulk')
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.HOTEL)
  bulkCreate(@CurrentUser() user: any, @Body() dto: BulkCreateRatesDto) {
    return this.rateService.bulkCreate(user.id, dto.rates);
  }

  // Hotel: Get all my rate cards (filterable by rate_type)
  @Get('my-rates')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.HOTEL)
  getMyRateCards(
    @CurrentUser() user: any,
    @Query('rate_type') rateType?: string,
  ) {
    return this.rateService.getHotelRateCards(user.id, rateType);
  }

  // Anyone authenticated: Get rates for a room type (filterable by rate_type)
  @Get('room-type/:roomTypeId')
  @UseGuards(JwtAuthGuard)
  getRatesForRoomType(
    @Param('roomTypeId', ParseUUIDPipe) roomTypeId: string,
    @Query('rate_type') rateType?: string,
    @CurrentUser() user?: any,
  ) {
    return this.rateService.getRatesForRoomType(roomTypeId, rateType as RateType, user);
  }

  // Hotel: Update a rate card
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.HOTEL)
  update(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRateCardDto,
  ) {
    return this.rateService.update(user.id, id, dto);
  }

  // Hotel: Delete a rate card
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.HOTEL)
  remove(@CurrentUser() user: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.rateService.remove(user.id, id);
  }
}
