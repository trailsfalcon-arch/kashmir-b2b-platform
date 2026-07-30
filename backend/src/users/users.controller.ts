import {
  Controller,
  Get,
  Patch,
  Post,
  Param,
  Body,
  Query,
  UseGuards,
  ParseUUIDPipe,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { UpdateUserDto, ChangePasswordDto } from './dto';
import { JwtAuthGuard, RolesGuard } from '../common/guards';
import { CurrentUser, Roles } from '../common/decorators';
import { UserRole } from '../common/enums';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // GET /users?role=agent — admin only (returns full PII for every user)
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  findAll(@Query('role') role?: string) {
    return this.usersService.findAll(role);
  }

  // GET /users/agents — list all verified agents (hotel use — preferred agents dropdown)
  @Get('agents')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.HOTEL, UserRole.ADMIN)
  getVerifiedAgents() {
    return this.usersService.findVerifiedAgents();
  }

  // GET /users/me — get current user profile
  @Get('me')
  @UseGuards(JwtAuthGuard)
  getMe(@CurrentUser() user: any) {
    return this.usersService.findById(user.id);
  }

  // GET /users/:id — self or admin
  @Get(':id')
  @UseGuards(JwtAuthGuard)
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: any) {
    if (user.role !== UserRole.ADMIN && user.id !== id) {
      throw new ForbiddenException('You can only view your own profile');
    }
    return this.usersService.findById(id);
  }

  // PATCH /users/:id — self or admin
  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: any,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    if (user.role !== UserRole.ADMIN && user.id !== id) {
      throw new ForbiddenException('You can only update your own profile');
    }
    // is_active is an admin-only lever — a user must not deactivate anyone,
    // including themselves, through the generic profile update.
    if (updateUserDto.is_active !== undefined && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only an admin can change account status');
    }
    return this.usersService.update(id, updateUserDto);
  }

  // PATCH /users/:id/verify — admin only (this is the KYC approval gate)
  @Patch(':id/verify')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  verify(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.verifyUser(id);
  }

  // POST /users/change-password
  @Post('change-password')
  @UseGuards(JwtAuthGuard)
  changePassword(
    @CurrentUser() user: any,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.usersService.changePassword(user.id, dto.current_password, dto.new_password);
  }
}
