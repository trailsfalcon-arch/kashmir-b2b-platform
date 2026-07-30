import {
  Controller,
  Get,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SearchService } from './search.service';
import { SearchAvailabilityDto } from './dto';
import { JwtAuthGuard, RolesGuard, VerifiedGuard } from '../common/guards';
import { Roles, CurrentUser } from '../common/decorators';
import { UserRole } from '../common/enums';

@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  // Agent searches for available hotels
  @Get('availability')
  @UseGuards(JwtAuthGuard, RolesGuard, VerifiedGuard)
  @Roles(UserRole.AGENT)
  searchAvailability(
    @CurrentUser() user: any,
    @Query() dto: SearchAvailabilityDto,
  ) {
    return this.searchService.searchAvailability(user.id, dto);
  }
}
