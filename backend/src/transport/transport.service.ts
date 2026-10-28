import {
  Injectable, Logger, NotFoundException, ForbiddenException,
  BadRequestException, ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, EntityManager } from 'typeorm';
import { Vehicle } from './entities/vehicle.entity';
import { TransportRoute } from './entities/transport-route.entity';
import { TransportBooking } from './entities/transport-booking.entity';
import {
  VehicleAvailability, TransportBookingStatus, TripType, VehicleType,
} from '../common/enums';
import { PlatformSettingsService } from '../platform-settings/platform-settings.service';
import { todayString } from '../utils/date.utils';
import {
  CreateVehicleDto, UpdateVehicleDto, UpdateAvailabilityDto,
  CreateRouteDto, UpdateRouteDto, SearchTransportDto,
  CreateTransportBookingDto, AcceptTransportBookingDto,
} from './dto';

/**
 * The other side of a transport job only needs enough to recognise and call
 * the counterparty. Loading the relation returns the whole user row
 * (verification notes, login and invite metadata, GST, address), so trim it.
 */
const toParty = (u: any) =>
  u ? {
    id: u.id,
    name: u.name,
    company_name: u.company_name,
    phone: u.phone,
    city: u.city,
    is_verified: u.is_verified,
  } : u;

/** Agent-facing shape. Never includes driver_payout. */
const toAgentView = (b: TransportBooking) => {
  const { driver_payout, ...rest } = b as any;
  return { ...rest, transporter: toParty(rest.transporter), agent: toParty(rest.agent) };
};

/** Transporter-facing shape. */
const toTransporterView = (b: TransportBooking) => {
  const row = b as any;
  return { ...row, agent: toParty(row.agent), transporter: toParty(row.transporter) };
};

@Injectable()
export class TransportService {
  private readonly logger = new Logger(TransportService.name);

  constructor(
    @InjectRepository(Vehicle) private readonly vehicleRepo: Repository<Vehicle>,
    @InjectRepository(TransportRoute) private readonly routeRepo: Repository<TransportRoute>,
    @InjectRepository(TransportBooking) private readonly bookingRepo: Repository<TransportBooking>,
    private readonly dataSource: DataSource,
    private readonly settingsService: PlatformSettingsService,
  ) {}

  // ═══════════════════════════ VEHICLES ═══════════════════════════

  async createVehicle(transporterId: string, dto: CreateVehicleDto): Promise<Vehicle> {
    const reg = dto.registration_number.toUpperCase().replace(/\s/g, '');
    const clash = await this.vehicleRepo.findOne({ where: { registration_number: reg } });
    if (clash) throw new ConflictException('That registration number is already on the platform');

    const vehicle = this.vehicleRepo.create({
      ...dto,
      registration_number: reg,
      transporter_id: transporterId,
      availability: VehicleAvailability.OFF_DUTY,
      availability_updated_at: new Date(),
    });
    return this.vehicleRepo.save(vehicle);
  }

  async myVehicles(transporterId: string): Promise<Vehicle[]> {
    return this.vehicleRepo.find({
      where: { transporter_id: transporterId },
      order: { created_at: 'DESC' },
    });
  }

  private async ownedVehicle(vehicleId: string, transporterId: string): Promise<Vehicle> {
    const vehicle = await this.vehicleRepo.findOne({ where: { id: vehicleId } });
    if (!vehicle) throw new NotFoundException('Vehicle not found');
    if (vehicle.transporter_id !== transporterId) {
      throw new ForbiddenException('That vehicle is not in your fleet');
    }
    return vehicle;
  }

  async updateVehicle(transporterId: string, vehicleId: string, dto: UpdateVehicleDto): Promise<Vehicle> {
    const vehicle = await this.ownedVehicle(vehicleId, transporterId);
    Object.assign(vehicle, dto);
    return this.vehicleRepo.save(vehicle);
  }

  /** The daily toggle. Deliberately cheap: one tap, no GPS. */
  async setAvailability(transporterId: string, vehicleId: string, dto: UpdateAvailabilityDto): Promise<Vehicle> {
    const vehicle = await this.ownedVehicle(vehicleId, transporterId);
    vehicle.availability = dto.availability;
    if (dto.current_base !== undefined) vehicle.current_base = dto.current_base;
    vehicle.availability_updated_at = new Date();
    return this.vehicleRepo.save(vehicle);
  }

  async removeVehicle(transporterId: string, vehicleId: string): Promise<{ message: string }> {
    const vehicle = await this.ownedVehicle(vehicleId, transporterId);
    const live = await this.bookingRepo.count({
      where: [
        { vehicle_id: vehicle.id, status: TransportBookingStatus.ACCEPTED },
        { vehicle_id: vehicle.id, status: TransportBookingStatus.REQUESTED },
      ],
    });
    if (live > 0) {
      throw new BadRequestException('This vehicle has live bookings. Deactivate it instead of deleting.');
    }
    await this.vehicleRepo.remove(vehicle);
    return { message: 'Vehicle removed' };
  }

  // ═══════════════════════════ ROUTE RATE CARDS ═══════════════════════════

  async createRoute(transporterId: string, dto: CreateRouteDto): Promise<TransportRoute> {
    if (dto.valid_from && dto.valid_to && dto.valid_from > dto.valid_to) {
      throw new BadRequestException('valid_from must be before valid_to');
    }
    // A full-day-at-disposal rate has no destination; every other type needs one.
    if (dto.trip_type !== TripType.FULL_DAY_LOCAL && !dto.to_location) {
      throw new BadRequestException('to_location is required for this trip type');
    }

    const route = this.routeRepo.create({
      ...dto,
      transporter_id: transporterId,
      to_location: dto.to_location ?? undefined,
      valid_from: dto.valid_from ?? undefined,
      valid_to: dto.valid_to ?? undefined,
    });
    return this.routeRepo.save(route);
  }

  async myRoutes(transporterId: string): Promise<TransportRoute[]> {
    return this.routeRepo.find({
      where: { transporter_id: transporterId },
      order: { from_location: 'ASC', to_location: 'ASC' },
    });
  }

  async updateRoute(transporterId: string, routeId: string, dto: UpdateRouteDto): Promise<TransportRoute> {
    const route = await this.routeRepo.findOne({ where: { id: routeId } });
    if (!route) throw new NotFoundException('Route not found');
    if (route.transporter_id !== transporterId) throw new ForbiddenException('Not your route');

    const from = dto.valid_from !== undefined ? dto.valid_from : route.valid_from;
    const to = dto.valid_to !== undefined ? dto.valid_to : route.valid_to;
    if (from && to && from > to) throw new BadRequestException('valid_from must be before valid_to');

    Object.assign(route, dto);
    return this.routeRepo.save(route);
  }

  async removeRoute(transporterId: string, routeId: string): Promise<{ message: string }> {
    const route = await this.routeRepo.findOne({ where: { id: routeId } });
    if (!route) throw new NotFoundException('Route not found');
    if (route.transporter_id !== transporterId) throw new ForbiddenException('Not your route');
    await this.routeRepo.remove(route);
    return { message: 'Route removed' };
  }

  // ═══════════════════════════ AGENT SEARCH ═══════════════════════════

  /**
   * Published rates valid on the travel date, from transporters who have at
   * least one matching vehicle marked available. Rate cards mean no bidding
   * round trip: the agent sees the price and books.
   */
  async search(dto: SearchTransportDto) {
    const qb = this.routeRepo
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.transporter', 't')
      .where('r.is_active = true')
      .andWhere('LOWER(r.from_location) = LOWER(:from)', { from: dto.from_location })
      .andWhere('(r.valid_from IS NULL OR r.valid_from <= :date)', { date: dto.travel_date })
      .andWhere('(r.valid_to IS NULL OR r.valid_to >= :date)', { date: dto.travel_date })
      .andWhere('t.is_active = true');

    if (dto.to_location) {
      qb.andWhere('LOWER(r.to_location) = LOWER(:to)', { to: dto.to_location });
    }
    if (dto.trip_type) qb.andWhere('r.trip_type = :tripType', { tripType: dto.trip_type });
    if (dto.vehicle_type) qb.andWhere('r.vehicle_type = :vt', { vt: dto.vehicle_type });

    const routes = await qb.orderBy('r.rate', 'ASC').getMany();
    if (routes.length === 0) return { results_count: 0, results: [] };

    // One query for the fleet behind every matching transporter.
    const transporterIds = [...new Set(routes.map((r) => r.transporter_id))];
    const vehicles = await this.vehicleRepo
      .createQueryBuilder('v')
      .where('v.transporter_id IN (:...ids)', { ids: transporterIds })
      .andWhere('v.is_active = true')
      .getMany();

    const results = routes
      .map((route) => {
        const fleet = vehicles.filter(
          (v) => v.transporter_id === route.transporter_id && v.vehicle_type === route.vehicle_type,
        );
        const available = fleet.filter((v) => v.availability === VehicleAvailability.AVAILABLE);
        if (dto.passengers) {
          const fits = fleet.some((v) => v.seats >= dto.passengers!);
          if (!fits) return null;
        }
        return {
          route_id: route.id,
          transporter: {
            id: route.transporter?.id,
            name: route.transporter?.name,
            company_name: route.transporter?.company_name,
            is_verified: route.transporter?.is_verified,
          },
          from_location: route.from_location,
          to_location: route.to_location,
          trip_type: route.trip_type,
          vehicle_type: route.vehicle_type,
          rate: Number(route.rate),
          included_km: route.included_km,
          extra_km_rate: route.extra_km_rate !== null ? Number(route.extra_km_rate) : null,
          estimated_hours: route.estimated_hours,
          driver_allowance_included: route.driver_allowance_included,
          tolls_and_permits_included: route.tolls_and_permits_included,
          notes: route.notes,
          fleet_size: fleet.length,
          vehicles_available_now: available.length,
          max_seats: fleet.reduce((m, v) => Math.max(m, v.seats), 0),
          bases: [...new Set(available.map((v) => v.current_base).filter(Boolean))],
        };
      })
      .filter(Boolean) as any[];

    // Transporters with a vehicle free right now surface first.
    results.sort((a, b) => {
      // Anyone with a vehicle free right now outranks anyone without, then cheapest first.
      const freeA = a.vehicles_available_now > 0 ? 1 : 0;
      const freeB = b.vehicles_available_now > 0 ? 1 : 0;
      if (freeA !== freeB) return freeB - freeA;
      return a.rate - b.rate;
    });

    return { search: dto, results_count: results.length, results };
  }

  // ═══════════════════════════ BOOKINGS ═══════════════════════════

  private async generateRef(manager: EntityManager): Promise<string> {
    const year = new Date().getFullYear();
    const rows = await manager.query(
      `INSERT INTO booking_ref_counters ("year", "last_value")
       VALUES ($1, 1)
       ON CONFLICT ("year")
       DO UPDATE SET "last_value" = booking_ref_counters."last_value" + 1
       RETURNING "last_value"`,
      [year],
    );
    return `ZTR-${year}-${String(Number(rows[0].last_value)).padStart(5, '0')}`;
  }

  async requestVehicle(agentId: string, dto: CreateTransportBookingDto) {
    const route = await this.routeRepo.findOne({ where: { id: dto.route_id } });
    if (!route) throw new NotFoundException('Route not found');
    if (!route.is_active) throw new BadRequestException('That rate is no longer offered');

    const today = todayString();
    if (dto.travel_date < today) throw new BadRequestException('Cannot book a past date');
    if (dto.return_date && dto.return_date < dto.travel_date) {
      throw new BadRequestException('return_date must be on or after travel_date');
    }
    if (route.valid_from && dto.travel_date < route.valid_from) {
      throw new BadRequestException(`That rate starts on ${route.valid_from}`);
    }
    if (route.valid_to && dto.travel_date > route.valid_to) {
      throw new BadRequestException(`That rate ended on ${route.valid_to}`);
    }

    const vehicles = dto.vehicles_required || 1;
    const commissionPercent = Number(
      (await this.settingsService.get('transport_commission_percent')) ?? 0,
    );
    const agentRate = Math.round(Number(route.rate) * vehicles * 100) / 100;
    const commission = Math.round((agentRate * commissionPercent) / 100 * 100) / 100;

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const booking_ref = await this.generateRef(queryRunner.manager);
      const booking = queryRunner.manager.create(TransportBooking, {
        booking_ref,
        agent_id: agentId,
        transporter_id: route.transporter_id,
        route_id: route.id,
        from_location: route.from_location,
        to_location: route.to_location ?? undefined,
        trip_type: route.trip_type,
        vehicle_type: route.vehicle_type,
        travel_date: dto.travel_date,
        return_date: dto.return_date ?? undefined,
        pickup_time: dto.pickup_time ?? undefined,
        pickup_address: dto.pickup_address ?? undefined,
        vehicles_required: vehicles,
        passengers: dto.passengers,
        lead_passenger_name: dto.lead_passenger_name,
        lead_passenger_phone: dto.lead_passenger_phone ?? undefined,
        special_requests: dto.special_requests ?? undefined,
        agent_rate: agentRate,
        platform_commission: commission,
        status: TransportBookingStatus.REQUESTED,
      });
      const saved = await queryRunner.manager.save(booking);
      await queryRunner.commitTransaction();
      return toAgentView(saved);
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  private async ownedBooking(id: string, transporterId: string): Promise<TransportBooking> {
    const booking = await this.bookingRepo.findOne({ where: { id } });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.transporter_id !== transporterId) throw new ForbiddenException('Not your booking');
    return booking;
  }

  async accept(transporterId: string, bookingId: string, dto: AcceptTransportBookingDto) {
    const booking = await this.ownedBooking(bookingId, transporterId);
    if (booking.status !== TransportBookingStatus.REQUESTED) {
      throw new BadRequestException(`Cannot accept a booking that is ${booking.status}`);
    }
    const vehicle = await this.ownedVehicle(dto.vehicle_id, transporterId);
    if (vehicle.vehicle_type !== booking.vehicle_type) {
      throw new BadRequestException(
        `Booking is for a ${booking.vehicle_type}, that vehicle is a ${vehicle.vehicle_type}`,
      );
    }
    if (vehicle.seats < booking.passengers) {
      throw new BadRequestException(
        `That vehicle seats ${vehicle.seats}, the booking is for ${booking.passengers} passengers`,
      );
    }

    booking.vehicle_id = vehicle.id;
    booking.driver_payout = dto.driver_payout ?? null;
    booking.status = TransportBookingStatus.ACCEPTED;
    booking.accepted_at = new Date();
    return this.bookingRepo.save(booking);
  }

  async decline(transporterId: string, bookingId: string, reason: string) {
    const booking = await this.ownedBooking(bookingId, transporterId);
    if (booking.status !== TransportBookingStatus.REQUESTED) {
      throw new BadRequestException(`Cannot decline a booking that is ${booking.status}`);
    }
    booking.status = TransportBookingStatus.DECLINED;
    booking.decline_reason = reason;
    return this.bookingRepo.save(booking);
  }

  async complete(transporterId: string, bookingId: string) {
    const booking = await this.ownedBooking(bookingId, transporterId);
    if (booking.status !== TransportBookingStatus.ACCEPTED) {
      throw new BadRequestException('Only an accepted booking can be completed');
    }
    booking.status = TransportBookingStatus.COMPLETED;
    booking.completed_at = new Date();
    return this.bookingRepo.save(booking);
  }

  async cancel(userId: string, role: string, bookingId: string, reason: string) {
    const booking = await this.bookingRepo.findOne({ where: { id: bookingId } });
    if (!booking) throw new NotFoundException('Booking not found');

    const isAgent = booking.agent_id === userId;
    const isTransporter = booking.transporter_id === userId;
    if (!isAgent && !isTransporter && role !== 'admin') {
      throw new NotFoundException('Booking not found');
    }
    if ([
      TransportBookingStatus.COMPLETED,
      TransportBookingStatus.CANCELLED,
      TransportBookingStatus.DECLINED,
    ].includes(booking.status)) {
      throw new BadRequestException(`Cannot cancel a booking that is ${booking.status}`);
    }

    booking.status = TransportBookingStatus.CANCELLED;
    booking.cancellation_reason = reason;
    booking.cancelled_at = new Date();
    const saved = await this.bookingRepo.save(booking);
    return isAgent ? toAgentView(saved) : saved;
  }

  async agentBookings(agentId: string, status?: TransportBookingStatus) {
    const where: any = { agent_id: agentId };
    if (status) where.status = status;
    const rows = await this.bookingRepo.find({
      where, relations: ['transporter', 'vehicle'], order: { created_at: 'DESC' },
    });
    return rows.map(toAgentView);
  }

  async transporterBookings(transporterId: string, status?: TransportBookingStatus) {
    const where: any = { transporter_id: transporterId };
    if (status) where.status = status;
    const rows = await this.bookingRepo.find({
      where, relations: ['agent', 'vehicle'], order: { created_at: 'DESC' },
    });
    return rows.map(toTransporterView);
  }
}
