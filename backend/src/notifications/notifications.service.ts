import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification, NotificationType } from './entities/notification.entity';
import { User } from '../users/entities/user.entity';
import { EmailService } from '../email/email.service';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectRepository(Notification)
    private readonly notifRepo: Repository<Notification>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly emailService: EmailService,
  ) {}

  // ── Helper: get user email ──
  private async getUserEmail(userId: string): Promise<{ email: string; name: string } | null> {
    const user = await this.userRepo.findOne({
      where: { id: userId },
      select: ['id', 'email', 'name'],
    });
    return user ? { email: user.email, name: user.name } : null;
  }

  // ── Create a notification ──
  async create(params: {
    userId: string;
    type: NotificationType;
    title: string;
    message: string;
    metadata?: Record<string, any>;
  }): Promise<Notification> {
    const notif = this.notifRepo.create({
      userId: params.userId,
      type: params.type,
      title: params.title,
      message: params.message,
      metadata: params.metadata || undefined,
    });
    return this.notifRepo.save(notif as Notification);
  }

  // ── Get notifications for a user ──
  async getForUser(userId: string, limit = 20): Promise<{
    notifications: Notification[];
    unread_count: number;
  }> {
    const [notifications, unreadCount] = await Promise.all([
      this.notifRepo.find({
        where: { userId },
        order: { createdAt: 'DESC' },
        take: limit,
      }),
      this.notifRepo.count({
        where: { userId, isRead: false },
      }),
    ]);

    return {
      notifications,
      unread_count: unreadCount,
    };
  }

  // ── Get unread count ──
  async getUnreadCount(userId: string): Promise<number> {
    return this.notifRepo.count({
      where: { userId, isRead: false },
    });
  }

  // ── Mark one as read ──
  async markRead(userId: string, notificationId: string): Promise<{ message: string }> {
    await this.notifRepo.update(
      { id: notificationId, userId },
      { isRead: true },
    );
    return { message: 'Marked as read' };
  }

  // ── Mark all as read ──
  async markAllRead(userId: string): Promise<{ message: string; count: number }> {
    const result = await this.notifRepo.update(
      { userId, isRead: false },
      { isRead: true },
    );
    return { message: 'All marked as read', count: result.affected || 0 };
  }

  // ═══════════════════════════════════════════
  // HELPER METHODS — in-app + email
  // ═══════════════════════════════════════════

  async notifyAgentApproved(agentId: string, agentName: string) {
    // In-app
    const notif = await this.create({
      userId: agentId,
      type: NotificationType.AGENT_APPROVED,
      title: 'Account Approved',
      message: `Welcome aboard, ${agentName}! Your agent account has been verified and approved. You can now search hotels and make bookings.`,
    });

    // Email
    try {
      const user = await this.getUserEmail(agentId);
      if (user) {
        await this.emailService.sendAgentApproved(user.email, user.name);
      }
    } catch (e) {
      this.logger.warn(`Failed to send agent approved email to ${agentId}: ${(e as Error).message}`);
    }

    return notif;
  }

  async notifyAgentRejected(agentId: string, reason: string) {
    const notif = await this.create({
      userId: agentId,
      type: NotificationType.AGENT_REJECTED,
      title: 'Account Verification Update',
      message: `Your account verification was not approved. Reason: ${reason}. Please contact support for more details.`,
    });

    try {
      const user = await this.getUserEmail(agentId);
      if (user) {
        await this.emailService.sendAgentRejected(user.email, user.name, reason);
      }
    } catch (e) {
      this.logger.warn(`Failed to send agent rejected email to ${agentId}: ${(e as Error).message}`);
    }

    return notif;
  }

  async notifyHotelApproved(hotelUserId: string, name: string) {
    const notif = await this.create({
      userId: hotelUserId,
      type: NotificationType.AGENT_APPROVED,
      title: 'Hotel Account Approved',
      message: `Welcome, ${name}! Your hotel partner account has been verified and approved. You can now manage your inventory and receive bookings.`,
    });

    try {
      const user = await this.getUserEmail(hotelUserId);
      if (user) {
        await this.emailService.sendAgentApproved(user.email, user.name);
      }
    } catch (e) {
      this.logger.warn(`Failed to send hotel approved email to ${hotelUserId}: ${(e as Error).message}`);
    }

    return notif;
  }

  async notifyHotelRejected(hotelUserId: string, reason: string) {
    const notif = await this.create({
      userId: hotelUserId,
      type: NotificationType.AGENT_REJECTED,
      title: 'Hotel Account Verification Update',
      message: `Your hotel verification was not approved. Reason: ${reason}. Please contact support for more details.`,
    });

    try {
      const user = await this.getUserEmail(hotelUserId);
      if (user) {
        await this.emailService.sendAgentRejected(user.email, user.name, reason);
      }
    } catch (e) {
      this.logger.warn(`Failed to send hotel rejected email to ${hotelUserId}: ${(e as Error).message}`);
    }

    return notif;
  }

  async notifyUpgradeApproved(hotelUserId: string, hotelName: string, category: string) {
    return this.create({
      userId: hotelUserId,
      type: NotificationType.AGENT_TIER_CHANGED,
      title: 'Category Upgrade Approved',
      message: `Great news! Your category upgrade request for ${hotelName} has been approved. Your new market category is "${category}".`,
      metadata: { hotel_name: hotelName, new_category: category },
    });
  }

  async notifyUpgradeRejected(hotelUserId: string, hotelName: string, reason: string) {
    return this.create({
      userId: hotelUserId,
      type: NotificationType.AGENT_REJECTED,
      title: 'Category Upgrade Request Update',
      message: `Your category upgrade request for ${hotelName} was not approved. Reason: ${reason}`,
      metadata: { hotel_name: hotelName, reason },
    });
  }

  async notifyAgentTierChanged(agentId: string, newTier: string) {
    const tierLabel = newTier === 'local' ? 'Local DMC' : 'Outbound';
    const notif = await this.create({
      userId: agentId,
      type: NotificationType.AGENT_TIER_CHANGED,
      title: 'Agent Tier Updated',
      message: `Your agent tier has been updated to ${tierLabel}. This affects the rates you see when searching for hotels.`,
      metadata: { new_tier: newTier },
    });

    try {
      const user = await this.getUserEmail(agentId);
      if (user) {
        await this.emailService.sendAgentTierChanged(user.email, user.name, newTier);
      }
    } catch (e) {
      this.logger.warn(`Failed to send agent tier changed email to ${agentId}: ${(e as Error).message}`);
    }

    return notif;
  }

  async notifyBookingConfirmed(agentId: string, bookingRef: string, hotelName: string) {
    const notif = await this.create({
      userId: agentId,
      type: NotificationType.BOOKING_CONFIRMED,
      title: 'Booking Confirmed',
      message: `Your booking ${bookingRef} at ${hotelName} has been confirmed.`,
      metadata: { booking_ref: bookingRef, hotel_name: hotelName },
    });

    try {
      const user = await this.getUserEmail(agentId);
      if (user) {
        await this.emailService.sendBookingConfirmed(user.email, user.name, bookingRef, hotelName);
      }
    } catch (e) {
      this.logger.warn(`Failed to send booking confirmed email to ${agentId}: ${(e as Error).message}`);
    }

    return notif;
  }

  async notifyBookingCancelled(userId: string, bookingRef: string, hotelName: string, reason?: string) {
    const notif = await this.create({
      userId,
      type: NotificationType.BOOKING_CANCELLED,
      title: 'Booking Cancelled',
      message: `Booking ${bookingRef} at ${hotelName} has been cancelled.${reason ? ` Reason: ${reason}` : ''}`,
      metadata: { booking_ref: bookingRef, hotel_name: hotelName },
    });

    try {
      const user = await this.getUserEmail(userId);
      if (user) {
        await this.emailService.sendBookingCancelled(user.email, user.name, bookingRef, hotelName, reason);
      }
    } catch (e) {
      this.logger.warn(`Failed to send booking cancelled email to ${userId}: ${(e as Error).message}`);
    }

    return notif;
  }

  async notifyNewBooking(hotelUserId: string, bookingRef: string, agentName: string, checkIn: string) {
    const notif = await this.create({
      userId: hotelUserId,
      type: NotificationType.NEW_BOOKING,
      title: 'New Booking Received',
      message: `New booking ${bookingRef} from ${agentName} for check-in ${checkIn}. Please review and confirm.`,
      metadata: { booking_ref: bookingRef, agent_name: agentName, check_in: checkIn },
    });

    try {
      const user = await this.getUserEmail(hotelUserId);
      if (user) {
        await this.emailService.sendNewBookingToHotel(user.email, user.name, bookingRef, agentName, checkIn);
      }
    } catch (e) {
      this.logger.warn(`Failed to send new booking email to hotel ${hotelUserId}: ${(e as Error).message}`);
    }

    return notif;
  }
}
