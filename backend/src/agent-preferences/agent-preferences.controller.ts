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
import { AgentPreferencesService } from './agent-preferences.service';
import { AddPreferredHotelDto, UpdatePreferredHotelDto } from './dto';
import { JwtAuthGuard, RolesGuard } from '../common/guards';
import { Roles, CurrentUser } from '../common/decorators';
import { UserRole } from '../common/enums';

@Controller('agent-preferences')
export class AgentPreferencesController {
  constructor(private readonly prefService: AgentPreferencesService) {}

  // Add hotel to preferred list
  @Post('preferred-hotels')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.AGENT)
  addPreferred(@CurrentUser() user: any, @Body() dto: AddPreferredHotelDto) {
    return this.prefService.addPreferred(user.id, dto);
  }

  // Get my preferred hotels
  @Get('preferred-hotels')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.AGENT)
  getPreferred(@CurrentUser() user: any, @Query('destination') destination?: string) {
    return this.prefService.getPreferred(user.id, destination);
  }

  // Update notes/priority for a preferred hotel
  @Patch('preferred-hotels/:hotelId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.AGENT)
  updatePreferred(
    @CurrentUser() user: any,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Body() updates: UpdatePreferredHotelDto,
  ) {
    return this.prefService.updatePreferred(user.id, hotelId, updates);
  }

  // Remove hotel from preferred list
  @Delete('preferred-hotels/:hotelId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.AGENT)
  removePreferred(
    @CurrentUser() user: any,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
  ) {
    return this.prefService.removePreferred(user.id, hotelId);
  }
}
