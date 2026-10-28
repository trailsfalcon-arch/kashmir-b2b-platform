import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn,
  ManyToOne, JoinColumn, Index,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { VehicleType, TripType } from '../../common/enums';

/**
 * A transporter's published price for a route and vehicle class.
 * This is the transport equivalent of a hotel rate card: the transporter
 * publishes what they want to be paid, so there is no bidding round trip.
 * Seasonal windows work the same way, both bounds nullable.
 */
@Entity('transport_routes')
@Index(['transporter_id', 'is_active'])
@Index(['from_location', 'to_location', 'vehicle_type'])
export class TransportRoute {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  transporter_id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'transporter_id' })
  transporter: User;

  @Column({ type: 'varchar', length: 100 })
  from_location: string;

  /** Null for full-day-at-disposal rates, where there is no fixed destination. */
  @Column({ type: 'varchar', length: 100, nullable: true })
  to_location: string | null;

  @Column({ type: 'enum', enum: TripType })
  trip_type: TripType;

  @Column({ type: 'enum', enum: VehicleType })
  vehicle_type: VehicleType;

  /** What the agent pays the transporter. Inclusive of the transporter's margin. */
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  rate: number;

  /** Optional guidance so agents can price a longer itinerary. */
  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  extra_km_rate: number | null;

  @Column({ type: 'smallint', nullable: true })
  included_km: number | null;

  @Column({ type: 'smallint', nullable: true })
  estimated_hours: number | null;

  @Column({ type: 'boolean', default: true })
  driver_allowance_included: boolean;

  @Column({ type: 'boolean', default: false })
  tolls_and_permits_included: boolean;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  // ── Seasonal validity, both bounds optional ──
  @Column({ type: 'date', nullable: true, default: null })
  valid_from: string | null;

  @Column({ type: 'date', nullable: true, default: null })
  valid_to: string | null;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
