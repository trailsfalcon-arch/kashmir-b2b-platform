import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn,
  ManyToOne, JoinColumn, Index,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Vehicle } from './vehicle.entity';
import { TransportRoute } from './transport-route.entity';
import { VehicleType, TripType, TransportBookingStatus } from '../../common/enums';

/**
 * An agent's request for a vehicle, and the transporter's commitment against it.
 *
 * Money model mirrors hotel bookings: the platform records the numbers and the
 * parties settle directly. agent_rate is what the agent pays the transporter.
 * driver_payout is what the transporter pays their driver or a subcontracted
 * owner, and is private to the transporter, so the difference is the
 * transporter's own margin on the job.
 */
@Entity('transport_bookings')
@Index(['agent_id', 'status'])
@Index(['transporter_id', 'status'])
export class TransportBooking {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 20, unique: true })
  booking_ref: string;

  @Column({ type: 'uuid' })
  agent_id: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'agent_id' })
  agent: User;

  @Column({ type: 'uuid' })
  transporter_id: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'transporter_id' })
  transporter: User;

  /** Assigned when the transporter accepts and commits a specific vehicle. */
  @Column({ type: 'uuid', nullable: true })
  vehicle_id: string | null;

  @ManyToOne(() => Vehicle, { nullable: true })
  @JoinColumn({ name: 'vehicle_id' })
  vehicle: Vehicle | null;

  /** The published route this was booked off, if any. */
  @Column({ type: 'uuid', nullable: true })
  route_id: string | null;

  @ManyToOne(() => TransportRoute, { nullable: true })
  @JoinColumn({ name: 'route_id' })
  route: TransportRoute | null;

  // ── Trip ──
  @Column({ type: 'varchar', length: 100 })
  from_location: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  to_location: string | null;

  @Column({ type: 'enum', enum: TripType })
  trip_type: TripType;

  @Column({ type: 'enum', enum: VehicleType })
  vehicle_type: VehicleType;

  @Column({ type: 'date' })
  travel_date: string;

  @Column({ type: 'date', nullable: true })
  return_date: string | null;

  @Column({ type: 'time', nullable: true })
  pickup_time: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  pickup_address: string | null;

  @Column({ type: 'smallint', default: 1 })
  vehicles_required: number;

  @Column({ type: 'smallint', default: 1 })
  passengers: number;

  // ── Guest ──
  @Column({ type: 'varchar', length: 150 })
  lead_passenger_name: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  lead_passenger_phone: string | null;

  @Column({ type: 'text', nullable: true })
  special_requests: string | null;

  // ── Money ──
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  agent_rate: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  platform_commission: number;

  /** Private to the transporter. Never returned on agent-facing endpoints. */
  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  driver_payout: number | null;

  // ── Lifecycle ──
  @Column({ type: 'enum', enum: TransportBookingStatus, default: TransportBookingStatus.REQUESTED })
  status: TransportBookingStatus;

  @Column({ type: 'text', nullable: true })
  decline_reason: string | null;

  @Column({ type: 'text', nullable: true })
  cancellation_reason: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  accepted_at: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  completed_at: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  cancelled_at: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
