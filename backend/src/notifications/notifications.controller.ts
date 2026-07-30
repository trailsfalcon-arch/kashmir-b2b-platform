import {
  Controller,
  Get,
  Patch,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../common/guards';
import { CurrentUser } from '../common/decorators';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly notifService: NotificationsService) {}

  // GET /notifications — list notifications for current user
  @Get()
  getMyNotifications(
    @CurrentUser() user: any,
    @Query('limit') limit?: string,
  ) {
    return this.notifService.getForUser(user.id, limit ? parseInt(limit) : 20);
  }

  // GET /notifications/unread-count — just the count for badge
  @Get('unread-count')
  getUnreadCount(@CurrentUser() user: any) {
    return this.notifService.getUnreadCount(user.id).then(count => ({ unread_count: count }));
  }

  // PATCH /notifications/:id/read — mark one as read
  @Patch(':id/read')
  markRead(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.notifService.markRead(user.id, id);
  }

  // PATCH /notifications/read-all — mark all as read
  @Patch('read-all')
  markAllRead(@CurrentUser() user: any) {
    return this.notifService.markAllRead(user.id);
  }
}
