import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { NotificationsService } from '../notifications/notifications.service';
import { HotelsService } from '../hotels/hotels.service';
import { In, Repository } from 'typeorm';
import { User, AgentType } from '../users/entities/user.entity';
import { Hotel } from '../hotels/entities/hotel.entity';
import { Booking } from '../bookings/entities/booking.entity';
import { VerificationStatus, UserRole, HotelStatus } from '../common/enums';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Hotel)
    private readonly hotelRepo: Repository<Hotel>,
    @InjectRepository(Booking)
    private readonly bookingRepo: Repository<Booking>,
    private readonly notifService: NotificationsService,
    private readonly hotelsService: HotelsService,
  ) {}

  // ═══════════════════════════════════════════
  // DASHBOARD — Platform overview stats
  // ═══════════════════════════════════════════
  async getDashboardStats() {
    const totalAgents = await this.userRepo.count({ where: { role: UserRole.AGENT } });
    const pendingAgents = await this.userRepo.count({
      where: { role: UserRole.AGENT, verification_status: VerificationStatus.PENDING },
    });
    const approvedAgents = await this.userRepo.count({
      where: { role: UserRole.AGENT, verification_status: VerificationStatus.APPROVED },
    });
    const localDmcAgents = await this.userRepo.count({
      where: { role: UserRole.AGENT, agent_type: AgentType.LOCAL },
    });
    const outboundAgents = await this.userRepo.count({
      where: { role: UserRole.AGENT, agent_type: AgentType.OUTBOUND },
    });

    const totalHotels = await this.hotelRepo.count();
    const activeHotels = await this.hotelRepo.count({ where: { status: 'active' as any } });

    let totalBookings = 0;
    let confirmedBookings = 0;
    let totalRevenue = 0;
    try {
      totalBookings = await this.bookingRepo.count();
      confirmedBookings = await this.bookingRepo.count({ where: { status: 'confirmed' as any } });
      const revenueResult = await this.bookingRepo
        .createQueryBuilder('b')
        .select('COALESCE(SUM(b.final_total), 0)', 'total')
        .where("b.status IN ('confirmed', 'completed')")
        .getRawOne();
      totalRevenue = Number(revenueResult?.total || 0);
    } catch (e) {
      this.logger.error(`Error calculating dashboard booking metrics: ${(e as Error).message}`, (e as Error).stack);
    }

    return {
      agents: {
        total: totalAgents,
        pending: pendingAgents,
        approved: approvedAgents,
        local_dmc: localDmcAgents,
        outbound: outboundAgents,
      },
      hotels: {
        total: totalHotels,
        active: activeHotels,
      },
      bookings: {
        total: totalBookings,
        confirmed: confirmedBookings,
        total_revenue: totalRevenue,
      },
    };
  }

  // ═══════════════════════════════════════════
  // AGENT MANAGEMENT
  // ═══════════════════════════════════════════

  async listAgents(filters?: {
    status?: string;
    agent_type?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const qb = this.userRepo
      .createQueryBuilder('u')
      .where('u.role = :role', { role: UserRole.AGENT })
      .orderBy('u.created_at', 'DESC');

    if (filters?.status) {
      qb.andWhere('u.verification_status = :status', { status: filters.status });
    }

    if (filters?.agent_type) {
      qb.andWhere('u.agent_type = :agentType', { agentType: filters.agent_type });
    }

    if (filters?.search) {
      qb.andWhere(
        '(LOWER(u.name) LIKE LOWER(:search) OR LOWER(u.email) LIKE LOWER(:search) OR LOWER(u.company_name) LIKE LOWER(:search))',
        { search: `%${filters.search}%` },
      );
    }

    const page = Math.max(1, Number(filters?.page) || 1);
    const limit = filters?.limit ? Math.max(1, Number(filters.limit)) : undefined;

    if (limit) {
      qb.skip((page - 1) * limit).take(limit);
    }

    const [agents, total] = await qb.getManyAndCount();

    return {
      count: total,
      total,
      page,
      limit: limit || total,
      total_pages: limit ? Math.ceil(total / limit) : 1,
      agents: agents.map((a) => ({
        id: a.id,
        name: a.name,
        email: a.email,
        phone: a.phone,
        company_name: a.company_name,
        agent_type: a.agent_type,
        city: a.city,
        state: a.state,
        home_state: a.home_state,
        destinations_served: a.destinations_served,
        verification_status: a.verification_status,
        is_verified: a.is_verified,
        is_active: a.is_active,
        created_at: a.created_at,
        last_login_at: a.last_login_at,
      })),
    };
  }

  async getAgentDetail(agentId: string) {
    const agent = await this.userRepo.findOne({
      where: { id: agentId, role: UserRole.AGENT },
    });

    if (!agent) throw new NotFoundException('Agent not found');

    let bookingCount = 0;
    let totalSpent = 0;
    try {
      bookingCount = await this.bookingRepo.count({
        where: { agent_id: agentId },
      });
      const spentResult = await this.bookingRepo
        .createQueryBuilder('b')
        .select('COALESCE(SUM(b.final_total), 0)', 'total')
        .where('b.agent_id = :agentId', { agentId })
        .andWhere("b.status IN ('confirmed', 'completed')")
        .getRawOne();
      totalSpent = Number(spentResult?.total || 0);
    } catch (e) {
      this.logger.warn(`Failed to fetch booking stats for agent ${agentId}: ${(e as Error).message}`);
    }

    return {
      ...agent,
      password_hash: undefined,
      booking_stats: {
        total_bookings: bookingCount,
        total_spent: totalSpent,
      },
    };
  }

  async approveAgent(agentId: string, notes?: string) {
    const agent = await this.userRepo.findOne({
      where: { id: agentId, role: UserRole.AGENT },
    });

    if (!agent) throw new NotFoundException('Agent not found');

    agent.verification_status = VerificationStatus.APPROVED;
    agent.is_verified = true;
    agent.verified_at = new Date();
    if (notes) agent.verification_notes = notes;

    const saved = await this.userRepo.save(agent);

    try {
      await this.notifService.notifyAgentApproved(agent.id, agent.name);
    } catch (e) {
      this.logger.warn(`Failed to send agent approved notification for ${agent.id}: ${(e as Error).message}`);
    }

    return saved;
  }

  async rejectAgent(agentId: string, reason: string) {
    const agent = await this.userRepo.findOne({
      where: { id: agentId, role: UserRole.AGENT },
    });

    if (!agent) throw new NotFoundException('Agent not found');
    if (!reason) throw new BadRequestException('Rejection reason is required');

    agent.verification_status = VerificationStatus.REJECTED;
    agent.is_verified = false;
    agent.verification_notes = reason;

    const saved = await this.userRepo.save(agent);

    try {
      await this.notifService.notifyAgentRejected(agent.id, reason);
    } catch (e) {
      this.logger.warn(`Failed to send agent rejected notification for ${agent.id}: ${(e as Error).message}`);
    }

    return saved;
  }

  async setAgentTier(agentId: string, agentType: AgentType) {
    const agent = await this.userRepo.findOne({
      where: { id: agentId, role: UserRole.AGENT },
    });

    if (!agent) throw new NotFoundException('Agent not found');

    agent.agent_type = agentType;
    const saved = await this.userRepo.save(agent);

    try {
      await this.notifService.notifyAgentTierChanged(agent.id, agentType);
    } catch (e) {
      this.logger.warn(`Failed to send agent tier changed notification for ${agent.id}: ${(e as Error).message}`);
    }

    return saved;
  }

  async toggleAgentActive(agentId: string) {
    const agent = await this.userRepo.findOne({
      where: { id: agentId, role: UserRole.AGENT },
    });

    if (!agent) throw new NotFoundException('Agent not found');

    agent.is_active = !agent.is_active;
    return this.userRepo.save(agent);
  }

  // ═══════════════════════════════════════════
  // HOTEL MANAGEMENT
  // ═══════════════════════════════════════════

  async listHotels(filters?: {
    status?: string;
    city?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const qb = this.hotelRepo
      .createQueryBuilder('h')
      .leftJoinAndSelect('h.user', 'u')
      .orderBy('h.created_at', 'DESC');

    if (filters?.status) {
      qb.andWhere('h.status = :status', { status: filters.status });
    }

    if (filters?.city) {
      qb.andWhere('LOWER(h.city) = LOWER(:city)', { city: filters.city });
    }

    if (filters?.search) {
      qb.andWhere(
        '(LOWER(h.hotel_name) LIKE LOWER(:search) OR LOWER(h.city) LIKE LOWER(:search))',
        { search: `%${filters.search}%` },
      );
    }

    const page = Math.max(1, Number(filters?.page) || 1);
    const limit = filters?.limit ? Math.max(1, Number(filters.limit)) : undefined;

    if (limit) {
      qb.skip((page - 1) * limit).take(limit);
    }

    const [hotels, total] = await qb.getManyAndCount();

    return {
      count: total,
      total,
      page,
      limit: limit || total,
      total_pages: limit ? Math.ceil(total / limit) : 1,
      hotels: hotels.map((h) => ({
        id: h.id,
        hotel_name: h.hotel_name,
        city: h.city,
        area: h.area,
        star_rating: h.star_rating,
        hotel_category: h.hotel_category,
        category_locked: h.category_locked,
        approved_category: h.approved_category,
        platform_score: h.platform_score,
        status: h.status,
        contact_phone: h.contact_phone,
        contact_email: h.contact_email,
        owner_name: h.user?.name || null,
        owner_email: h.user?.email || null,
        created_at: h.created_at,
      })),
    };
  }

  async getHotelDetail(hotelId: string) {
    const hotel = await this.hotelRepo.findOne({
      where: { id: hotelId },
      relations: ['user'],
    });

    if (!hotel) throw new NotFoundException('Hotel not found');

    let bookingCount = 0;
    let totalRevenue = 0;
    try {
      bookingCount = await this.bookingRepo.count({
        where: { hotel_id: hotelId },
      });
      const revenueResult = await this.bookingRepo
        .createQueryBuilder('b')
        .select('COALESCE(SUM(b.hotel_payout), 0)', 'total')
        .where('b.hotel_id = :hotelId', { hotelId })
        .andWhere("b.status IN ('confirmed', 'completed')")
        .getRawOne();
      totalRevenue = Number(revenueResult?.total || 0);
    } catch (e) {
      this.logger.warn(`Failed to fetch booking stats for hotel ${hotelId}: ${(e as Error).message}`);
    }

    return {
      ...hotel,
      user: hotel.user
        ? { id: hotel.user.id, name: hotel.user.name, email: hotel.user.email }
        : null,
      booking_stats: {
        total_bookings: bookingCount,
        total_revenue: totalRevenue,
      },
    };
  }

  async toggleHotelStatus(hotelId: string) {
    const hotel = await this.hotelRepo.findOne({ where: { id: hotelId } });
    if (!hotel) throw new NotFoundException('Hotel not found');

    hotel.status = hotel.status === 'active' ? ('inactive' as any) : ('active' as any);
    return this.hotelRepo.save(hotel);
  }

  // ═══════════════════════════════════════════
  // CATEGORY UPGRADE REQUESTS
  // ═══════════════════════════════════════════

  async listUpgradeRequests(status?: string) {
    return this.hotelsService.listUpgradeRequests(status);
  }

  async approveUpgradeRequest(requestId: string, adminId: string, notes?: string) {
    const result = await this.hotelsService.approveUpgradeRequest(requestId, adminId, notes);

    try {
      const hotel = await this.hotelRepo.findOne({ where: { id: result.hotel_id } });
      if (hotel) {
        await this.notifService.notifyUpgradeApproved(hotel.user_id, hotel.hotel_name, result.requested_category);
      }
    } catch (e) {
      this.logger.warn(`Failed to send upgrade approved notification for hotel ${result.hotel_id}: ${(e as Error).message}`);
    }

    return result;
  }

  async rejectUpgradeRequest(requestId: string, adminId: string, notes: string) {
    const result = await this.hotelsService.rejectUpgradeRequest(requestId, adminId, notes);

    try {
      const hotel = await this.hotelRepo.findOne({ where: { id: result.hotel_id } });
      if (hotel) {
        await this.notifService.notifyUpgradeRejected(hotel.user_id, hotel.hotel_name, notes);
      }
    } catch (e) {
      this.logger.warn(`Failed to send upgrade rejected notification for hotel ${result.hotel_id}: ${(e as Error).message}`);
    }

    return result;
  }

  async lockHotelCategory(hotelId: string, category: string) {
    return this.hotelsService.adminLockCategory(hotelId, category);
  }

  // ═══════════════════════════════════════════
  // BOOKINGS OVERVIEW
  // ═══════════════════════════════════════════

  async listBookings(filters?: {
    status?: string;
    limit?: number;
  }) {
    const qb = this.bookingRepo
      .createQueryBuilder('b')
      .leftJoinAndSelect('b.hotel', 'hotel')
      .leftJoinAndSelect('b.room_type', 'rt')
      .orderBy('b.created_at', 'DESC');

    if (filters?.status) {
      qb.andWhere('b.status = :status', { status: filters.status });
    }

    if (filters?.limit) {
      qb.limit(filters.limit);
    } else {
      qb.limit(50);
    }

    const bookings = await qb.getMany();

    return {
      count: bookings.length,
      bookings,
    };
  }

  // ═══════════════════════════════════════════
  // HOTEL USER MANAGEMENT (signups/approvals)
  // ═══════════════════════════════════════════

  async listHotelUsers(filters?: { status?: string; search?: string }) {
    const qb = this.userRepo
      .createQueryBuilder('u')
      .where('u.role = :role', { role: UserRole.HOTEL })
      .orderBy('u.created_at', 'DESC');

    if (filters?.status) {
      qb.andWhere('u.verification_status = :status', { status: filters.status });
    }

    if (filters?.search) {
      qb.andWhere(
        '(LOWER(u.name) LIKE LOWER(:search) OR LOWER(u.email) LIKE LOWER(:search) OR LOWER(u.company_name) LIKE LOWER(:search))',
        { search: `%${filters.search}%` },
      );
    }

    const users = await qb.getMany();

    return {
      count: users.length,
      users: users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        company_name: u.company_name,
        city: u.city,
        state: u.state,
        gst_number: u.gst_number,
        address: u.address,
        verification_status: u.verification_status,
        verification_notes: u.verification_notes,
        is_verified: u.is_verified,
        is_active: u.is_active,
        created_at: u.created_at,
      })),
    };
  }

  async approveHotelUser(userId: string, notes?: string) {
    const user = await this.userRepo.findOne({
      where: { id: userId, role: UserRole.HOTEL },
    });
    if (!user) throw new NotFoundException('Hotel user not found');

    user.verification_status = VerificationStatus.APPROVED;
    user.is_verified = true;
    user.verified_at = new Date();
    if (notes) user.verification_notes = notes;

    const saved = await this.userRepo.save(user);

    await this.hotelRepo.update({ user_id: userId }, { status: HotelStatus.ACTIVE });

    try {
      await this.notifService.notifyHotelApproved(user.id, user.company_name || user.name);
    } catch (e) {
      this.logger.warn(`Failed to send hotel approved notification for ${user.id}: ${(e as Error).message}`);
    }

    return saved;
  }

  async togglePortalChoice(hotelId: string) {
    return this.hotelsService.togglePortalChoice(hotelId);
  }

  async toggleAgentsChoice(hotelId: string) {
    return this.hotelsService.toggleAgentsChoice(hotelId);
  }

  async getAgentLeaderboard(limit = 10) {
    const rows = await this.bookingRepo
      .createQueryBuilder('b')
      .select('b.agent_id', 'agent_id')
      .addSelect('COUNT(*)', 'bookings')
      .addSelect('COALESCE(SUM(b.final_total), 0)', 'volume')
      .where("b.status IN ('confirmed', 'completed')")
      .groupBy('b.agent_id')
      .orderBy('volume', 'DESC')
      .limit(Math.min(Number(limit) || 10, 50))
      .getRawMany();

    if (rows.length === 0) return { count: 0, agents: [] };

    const ids = rows.map((r) => r.agent_id);
    const users = await this.userRepo.find({ where: { id: In(ids) } });
    const byId = new Map(users.map((u) => [u.id, u]));

    return {
      count: rows.length,
      agents: rows.map((r) => {
        const u = byId.get(r.agent_id);
        return {
          agent_id: r.agent_id,
          name: u?.name,
          company_name: u?.company_name,
          bookings: Number(r.bookings),
          volume: Number(r.volume),
        };
      }),
    };
  }

  async rejectHotelUser(userId: string, reason: string) {
    const user = await this.userRepo.findOne({
      where: { id: userId, role: UserRole.HOTEL },
    });
    if (!user) throw new NotFoundException('Hotel user not found');
    if (!reason) throw new BadRequestException('Rejection reason is required');

    user.verification_status = VerificationStatus.REJECTED;
    user.is_verified = false;
    user.verification_notes = reason;

    const saved = await this.userRepo.save(user);

    try {
      await this.notifService.notifyHotelRejected(user.id, reason);
    } catch (e) {
      this.logger.warn(`Failed to send hotel rejected notification for ${user.id}: ${(e as Error).message}`);
    }

    return saved;
  }
}
