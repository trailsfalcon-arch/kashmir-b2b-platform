import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, In } from 'typeorm';
import { Booking } from '../bookings/entities/booking.entity';
import { RoomType } from '../room-types/entities/room-type.entity';
import { Inventory } from '../inventory/entities/inventory.entity';
import { HotelsService } from '../hotels/hotels.service';
import { BookingStatus } from '../common/enums';

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Booking)
    private readonly bookingRepo: Repository<Booking>,
    @InjectRepository(RoomType)
    private readonly roomTypeRepo: Repository<RoomType>,
    @InjectRepository(Inventory)
    private readonly inventoryRepo: Repository<Inventory>,
    private readonly hotelsService: HotelsService,
  ) {}

  private async getHotelId(userId: string): Promise<string> {
    const hotel = await this.hotelsService.findByUserId(userId);
    return hotel.id;
  }

  // ═══════════════════════════════════════
  // DASHBOARD SUMMARY
  // ═══════════════════════════════════════
  async getDashboardSummary(userId: string) {
    const hotelId = await this.getHotelId(userId);
    const today = new Date().toISOString().split('T')[0];
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

    // Get all bookings for this hotel
    const allBookings = await this.bookingRepo.find({
      where: { hotel_id: hotelId },
      relations: ['agent', 'room_type'],
      order: { created_at: 'DESC' },
    });

    const pending = allBookings.filter(b => b.status === BookingStatus.PENDING);
    const confirmed = allBookings.filter(b => b.status === BookingStatus.CONFIRMED);
    const completed = allBookings.filter(b => b.status === BookingStatus.COMPLETED);
    const cancelled = allBookings.filter(b => b.status === BookingStatus.CANCELLED);
    const held = allBookings.filter(b => b.status === BookingStatus.HELD);

    const todayArrivals = confirmed.filter(b => b.check_in === today);
    const todayDepartures = confirmed.filter(b => b.check_out === today);
    const tomorrowArrivals = confirmed.filter(b => b.check_in === tomorrow);

    // Tonight's occupancy
    const activeTonight = allBookings.filter(
      b => [BookingStatus.CONFIRMED, BookingStatus.PENDING].includes(b.status as BookingStatus)
        && b.check_in <= today && b.check_out > today,
    );
    const roomsOccupiedTonight = activeTonight.reduce((sum, b) => sum + b.rooms, 0);

    // Total rooms in hotel
    const roomTypes = await this.roomTypeRepo.find({ where: { hotel_id: hotelId, is_active: true } });
    const totalRooms = roomTypes.reduce((sum, rt) => sum + (rt.total_rooms || 0), 0);

    // Revenue
    const completedRevenue = completed.reduce((sum, b) => sum + Number(b.final_total || 0), 0);
    const confirmedRevenue = confirmed.reduce((sum, b) => sum + Number(b.final_total || 0), 0);

    // This week revenue (last 7 days completed)
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekAgoStr = weekAgo.toISOString().split('T')[0];
    const thisWeekCompleted = completed.filter(
      b => b.checked_out_at && b.checked_out_at >= weekAgo,
    );
    const thisWeekRevenue = thisWeekCompleted.reduce((sum, b) => sum + Number(b.final_total || 0), 0);

    // Last week
    const twoWeeksAgo = new Date();
    twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);
    const lastWeekCompleted = completed.filter(
      b => b.checked_out_at && b.checked_out_at >= twoWeeksAgo && b.checked_out_at < weekAgo,
    );
    const lastWeekRevenue = lastWeekCompleted.reduce((sum, b) => sum + Number(b.final_total || 0), 0);

    return {
      today,
      counts: {
        total: allBookings.length,
        pending: pending.length,
        confirmed: confirmed.length,
        completed: completed.length,
        cancelled: cancelled.length,
        held: held.length,
      },
      today_ops: {
        arrivals: todayArrivals.map(b => ({
          id: b.id,
          booking_ref: b.booking_ref,
          guest_name: b.guest_name,
          rooms: b.rooms,
          nights: b.nights,
          room_type: b.room_type?.name,
          check_in: b.check_in,
          check_out: b.check_out,
          agent_name: b.agent?.name,
        })),
        departures: todayDepartures.map(b => ({
          id: b.id,
          booking_ref: b.booking_ref,
          guest_name: b.guest_name,
          rooms: b.rooms,
          room_type: b.room_type?.name,
          agent_name: b.agent?.name,
        })),
        tomorrow_arrivals: tomorrowArrivals.length,
      },
      occupancy: {
        rooms_occupied: roomsOccupiedTonight,
        total_rooms: totalRooms,
        occupancy_percent: totalRooms > 0 ? Math.round((roomsOccupiedTonight / totalRooms) * 100) : 0,
      },
      revenue: {
        completed: Math.round(completedRevenue),
        confirmed_pipeline: Math.round(confirmedRevenue),
        this_week: Math.round(thisWeekRevenue),
        last_week: Math.round(lastWeekRevenue),
        week_change_percent: lastWeekRevenue > 0
          ? Math.round(((thisWeekRevenue - lastWeekRevenue) / lastWeekRevenue) * 100)
          : thisWeekRevenue > 0 ? 100 : 0,
      },
      recent_bookings: allBookings.slice(0, 8).map(b => ({
        id: b.id,
        booking_ref: b.booking_ref,
        guest_name: b.guest_name,
        agent_name: b.agent?.name,
        room_type: b.room_type?.name,
        check_in: b.check_in,
        check_out: b.check_out,
        nights: b.nights,
        rooms: b.rooms,
        final_total: Number(b.final_total),
        status: b.status,
        created_at: b.created_at,
      })),
      pending_bookings: pending.map(b => ({
        id: b.id,
        booking_ref: b.booking_ref,
        guest_name: b.guest_name,
        agent_name: b.agent?.name,
        room_type: b.room_type?.name,
        check_in: b.check_in,
        check_out: b.check_out,
        nights: b.nights,
        rooms: b.rooms,
        final_total: Number(b.final_total),
        created_at: b.created_at,
      })),
      room_types: roomTypes.map(rt => ({
        id: rt.id,
        name: rt.name,
        total_rooms: rt.total_rooms,
        base_price: Number(rt.base_price),
      })),
    };
  }

  // ═══════════════════════════════════════
  // OCCUPANCY DATA (for charts)
  // ═══════════════════════════════════════
  async getOccupancyData(userId: string, startDate: string, endDate: string) {
    const hotelId = await this.getHotelId(userId);

    const roomTypes = await this.roomTypeRepo.find({ where: { hotel_id: hotelId, is_active: true } });
    const totalRooms = roomTypes.reduce((sum, rt) => sum + (rt.total_rooms || 0), 0);

    // Get all confirmed/completed bookings that overlap with the date range
    const bookings = await this.bookingRepo
      .createQueryBuilder('b')
      .where('b.hotel_id = :hotelId', { hotelId })
      .andWhere('b.status IN (:...statuses)', {
        statuses: [BookingStatus.CONFIRMED, BookingStatus.COMPLETED, BookingStatus.PENDING],
      })
      .andWhere('b.check_in <= :endDate', { endDate })
      .andWhere('b.check_out > :startDate', { startDate })
      .getMany();

    // Build per-day occupancy
    const result: { date: string; rooms_occupied: number; total_rooms: number; occupancy_percent: number }[] = [];
    const current = new Date(startDate);
    const end = new Date(endDate);

    while (current <= end) {
      const dateStr = current.toISOString().split('T')[0];
      const roomsOccupied = bookings
        .filter(b => b.check_in <= dateStr && b.check_out > dateStr)
        .reduce((sum, b) => sum + b.rooms, 0);

      result.push({
        date: dateStr,
        rooms_occupied: roomsOccupied,
        total_rooms: totalRooms,
        occupancy_percent: totalRooms > 0 ? Math.round((roomsOccupied / totalRooms) * 100) : 0,
      });

      current.setDate(current.getDate() + 1);
    }

    return result;
  }

  // ═══════════════════════════════════════
  // REVENUE BREAKDOWN
  // ═══════════════════════════════════════
  async getRevenueData(userId: string, period: string = 'monthly', months: number = 6) {
    const hotelId = await this.getHotelId(userId);

    const sinceDate = new Date();
    sinceDate.setMonth(sinceDate.getMonth() - months);
    const sinceDateStr = sinceDate.toISOString().split('T')[0];

    const bookings = await this.bookingRepo
      .createQueryBuilder('b')
      .where('b.hotel_id = :hotelId', { hotelId })
      .andWhere('b.status IN (:...statuses)', {
        statuses: [BookingStatus.CONFIRMED, BookingStatus.COMPLETED],
      })
      .andWhere('b.created_at >= :since', { since: sinceDate })
      .leftJoinAndSelect('b.room_type', 'rt')
      .orderBy('b.created_at', 'ASC')
      .getMany();

    // Monthly aggregation
    const monthlyMap: Record<string, { revenue: number; bookings: number; room_nights: number }> = {};
    for (const b of bookings) {
      const month = b.created_at.toISOString().slice(0, 7); // YYYY-MM
      if (!monthlyMap[month]) monthlyMap[month] = { revenue: 0, bookings: 0, room_nights: 0 };
      monthlyMap[month].revenue += Number(b.final_total || 0);
      monthlyMap[month].bookings += 1;
      monthlyMap[month].room_nights += b.rooms * b.nights;
    }

    const monthly = Object.entries(monthlyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, data]) => ({
        month,
        ...data,
        revenue: Math.round(data.revenue),
        adr: data.room_nights > 0 ? Math.round(data.revenue / data.room_nights) : 0,
      }));

    // By room type
    const byRoomType: Record<string, { name: string; revenue: number; bookings: number; room_nights: number }> = {};
    for (const b of bookings) {
      const rtId = b.room_type_id;
      const rtName = b.room_type?.name || 'Unknown';
      if (!byRoomType[rtId]) byRoomType[rtId] = { name: rtName, revenue: 0, bookings: 0, room_nights: 0 };
      byRoomType[rtId].revenue += Number(b.final_total || 0);
      byRoomType[rtId].bookings += 1;
      byRoomType[rtId].room_nights += b.rooms * b.nights;
    }

    const roomTypeBreakdown = Object.values(byRoomType).map(rt => ({
      ...rt,
      revenue: Math.round(rt.revenue),
      adr: rt.room_nights > 0 ? Math.round(rt.revenue / rt.room_nights) : 0,
    })).sort((a, b) => b.revenue - a.revenue);

    return { monthly, by_room_type: roomTypeBreakdown };
  }

  // ═══════════════════════════════════════
  // TOP AGENTS
  // ═══════════════════════════════════════
  async getTopAgents(userId: string, sortBy: string = 'revenue', limit: number = 10) {
    const hotelId = await this.getHotelId(userId);

    const bookings = await this.bookingRepo
      .createQueryBuilder('b')
      .where('b.hotel_id = :hotelId', { hotelId })
      .andWhere('b.status IN (:...statuses)', {
        statuses: [BookingStatus.CONFIRMED, BookingStatus.COMPLETED, BookingStatus.PENDING],
      })
      .leftJoinAndSelect('b.agent', 'agent')
      .getMany();

    const agentMap: Record<string, {
      agent_id: string;
      agent_name: string;
      agent_email: string;
      total_bookings: number;
      total_revenue: number;
      total_room_nights: number;
      confirmed: number;
      completed: number;
      cancelled: number;
      avg_lead_time: number;
      lead_times: number[];
    }> = {};

    // Also get cancellations for the cancel rate
    const allBookings = await this.bookingRepo.find({
      where: { hotel_id: hotelId },
      relations: ['agent'],
    });

    for (const b of allBookings) {
      const aid = b.agent_id;
      if (!agentMap[aid]) {
        agentMap[aid] = {
          agent_id: aid,
          agent_name: b.agent?.name || 'Unknown',
          agent_email: b.agent?.email || '',
          total_bookings: 0,
          total_revenue: 0,
          total_room_nights: 0,
          confirmed: 0,
          completed: 0,
          cancelled: 0,
          avg_lead_time: 0,
          lead_times: [],
        };
      }

      agentMap[aid].total_bookings += 1;

      if ([BookingStatus.CONFIRMED, BookingStatus.COMPLETED, BookingStatus.PENDING].includes(b.status as BookingStatus)) {
        agentMap[aid].total_revenue += Number(b.final_total || 0);
        agentMap[aid].total_room_nights += b.rooms * b.nights;
      }
      if (b.status === BookingStatus.CONFIRMED) agentMap[aid].confirmed += 1;
      if (b.status === BookingStatus.COMPLETED) agentMap[aid].completed += 1;
      if (b.status === BookingStatus.CANCELLED) agentMap[aid].cancelled += 1;

      // Lead time: days between booking creation and check-in
      if (b.created_at && b.check_in) {
        const created = new Date(b.created_at);
        const checkIn = new Date(b.check_in);
        const leadDays = Math.max(0, Math.ceil((checkIn.getTime() - created.getTime()) / 86400000));
        agentMap[aid].lead_times.push(leadDays);
      }
    }

    const agents = Object.values(agentMap).map(a => ({
      ...a,
      total_revenue: Math.round(a.total_revenue),
      cancel_rate: a.total_bookings > 0
        ? Math.round((a.cancelled / a.total_bookings) * 100)
        : 0,
      avg_lead_time: a.lead_times.length > 0
        ? Math.round(a.lead_times.reduce((s, v) => s + v, 0) / a.lead_times.length)
        : 0,
      lead_times: undefined, // remove from response
    }));

    if (sortBy === 'volume') {
      agents.sort((a, b) => b.total_bookings - a.total_bookings);
    } else {
      agents.sort((a, b) => b.total_revenue - a.total_revenue);
    }

    return agents.slice(0, limit);
  }

  // ═══════════════════════════════════════
  // ROOM TYPE PERFORMANCE
  // ═══════════════════════════════════════
  async getRoomTypePerformance(userId: string) {
    const hotelId = await this.getHotelId(userId);

    const roomTypes = await this.roomTypeRepo.find({ where: { hotel_id: hotelId } });
    const bookings = await this.bookingRepo.find({
      where: { hotel_id: hotelId },
    });

    return roomTypes.map(rt => {
      const rtBookings = bookings.filter(b => b.room_type_id === rt.id);
      const active = rtBookings.filter(b =>
        [BookingStatus.CONFIRMED, BookingStatus.COMPLETED, BookingStatus.PENDING].includes(b.status as BookingStatus),
      );
      const revenue = active.reduce((sum, b) => sum + Number(b.final_total || 0), 0);
      const roomNights = active.reduce((sum, b) => sum + b.rooms * b.nights, 0);
      const cancelled = rtBookings.filter(b => b.status === BookingStatus.CANCELLED).length;

      return {
        room_type_id: rt.id,
        name: rt.name,
        total_rooms: rt.total_rooms,
        base_price: Number(rt.base_price),
        total_bookings: rtBookings.length,
        active_bookings: active.length,
        revenue: Math.round(revenue),
        room_nights: roomNights,
        adr: roomNights > 0 ? Math.round(revenue / roomNights) : 0,
        cancellations: cancelled,
        cancel_rate: rtBookings.length > 0 ? Math.round((cancelled / rtBookings.length) * 100) : 0,
      };
    }).sort((a, b) => b.revenue - a.revenue);
  }

  // ═══════════════════════════════════════
  // CANCELLATION ANALYTICS
  // ═══════════════════════════════════════
  async getCancellationData(userId: string) {
    const hotelId = await this.getHotelId(userId);

    const allBookings = await this.bookingRepo.find({
      where: { hotel_id: hotelId },
      relations: ['agent', 'room_type'],
    });

    const total = allBookings.length;
    const cancelled = allBookings.filter(b => b.status === BookingStatus.CANCELLED);
    const overallRate = total > 0 ? Math.round((cancelled.length / total) * 100) : 0;

    // Lost revenue
    const lostRevenue = cancelled.reduce((sum, b) => sum + Number(b.final_total || 0), 0);

    // By agent
    const agentCancels: Record<string, {
      agent_name: string;
      total: number;
      cancelled: number;
      lost_revenue: number;
    }> = {};

    for (const b of allBookings) {
      const aid = b.agent_id;
      if (!agentCancels[aid]) {
        agentCancels[aid] = {
          agent_name: b.agent?.name || 'Unknown',
          total: 0,
          cancelled: 0,
          lost_revenue: 0,
        };
      }
      agentCancels[aid].total += 1;
      if (b.status === BookingStatus.CANCELLED) {
        agentCancels[aid].cancelled += 1;
        agentCancels[aid].lost_revenue += Number(b.final_total || 0);
      }
    }

    const byAgent = Object.values(agentCancels)
      .map(a => ({
        ...a,
        cancel_rate: a.total > 0 ? Math.round((a.cancelled / a.total) * 100) : 0,
        lost_revenue: Math.round(a.lost_revenue),
      }))
      .sort((a, b) => b.cancel_rate - a.cancel_rate);

    // Monthly trend
    const monthlyMap: Record<string, { total: number; cancelled: number }> = {};
    for (const b of allBookings) {
      const month = b.created_at.toISOString().slice(0, 7);
      if (!monthlyMap[month]) monthlyMap[month] = { total: 0, cancelled: 0 };
      monthlyMap[month].total += 1;
      if (b.status === BookingStatus.CANCELLED) monthlyMap[month].cancelled += 1;
    }

    const monthly = Object.entries(monthlyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, data]) => ({
        month,
        ...data,
        rate: data.total > 0 ? Math.round((data.cancelled / data.total) * 100) : 0,
      }));

    return {
      overall: {
        total_bookings: total,
        cancelled: cancelled.length,
        cancel_rate: overallRate,
        lost_revenue: Math.round(lostRevenue),
      },
      by_agent: byAgent,
      monthly,
    };
  }
}
