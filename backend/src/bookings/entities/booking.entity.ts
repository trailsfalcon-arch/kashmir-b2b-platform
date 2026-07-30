import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Hotel } from '../../hotels/entities/hotel.entity';
import { RoomType } from '../../room-types/entities/room-type.entity';
import { BookingStatus, PaymentStatus, MealPlan, OccupancyType } from '../../common/enums';

@Entity('bookings')
export class Booking {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 20, unique: true })
  booking_ref: string;

  // ── Relationships ──
  @Column({ type: 'uuid' })
  agent_id: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'agent_id' })
  agent: User;

  @Column({ type: 'uuid' })
  hotel_id: string;

  @ManyToOne(() => Hotel)
  @JoinColumn({ name: 'hotel_id' })
  hotel: Hotel;

  @Column({ type: 'uuid' })
  room_type_id: string;

  @ManyToOne(() => RoomType)
  @JoinColumn({ name: 'room_type_id' })
  room_type: RoomType;

  // ── What was booked ──
  @Column({ type: 'enum', enum: MealPlan })
  meal_plan: MealPlan;

  @Column({ type: 'enum', enum: OccupancyType })
  occupancy_type: OccupancyType;

  @Column({ type: 'date' })
  check_in: string;

  @Column({ type: 'date' })
  check_out: string;

  @Column({ type: 'smallint' })
  nights: number;

  @Column({ type: 'smallint' })
  rooms: number;

  @Column({ type: 'smallint', default: 2 })
  adults_per_room: number;

  @Column({ type: 'smallint', default: 0 })
  children_with_bed: number; // per room

  @Column({ type: 'smallint', default: 0 })
  children_no_bed: number; // per room

  @Column({ type: 'smallint', default: 0 })
  infants: number; // per room

  @Column({ type: 'smallint', default: 0 })
  extra_beds: number; // per room

  // ── Guest info ──
  @Column({ type: 'varchar', length: 150 })
  guest_name: string;

  @Column({ type: 'varchar', length: 20 })
  guest_phone: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  guest_email: string | null;

  @Column({ type: 'text', nullable: true })
  special_requests: string | null;

  // ═══════════════════════════════════════
  // 3-LAYER PRICING
  // ═══════════════════════════════════════

  // Per-room-per-night base rate from rate card
  @Column({ type: 'decimal', precision: 12, scale: 2 })
  rate_per_room_night: number;

  // Layer 1: Standard total (room rate + extras) × rooms × nights
  @Column({ type: 'decimal', precision: 12, scale: 2 })
  standard_total: number;

  // Layer 2: Agent rate total (after rate plan discount)
  @Column({ type: 'decimal', precision: 12, scale: 2 })
  agent_rate_total: number;

  @Column({ type: 'boolean', default: false })
  has_special_rate: boolean;

  @Column({ type: 'uuid', nullable: true })
  rate_plan_id: string | null;

  // Which rate card priced this booking — the audit trail for the base rate,
  // mirroring rate_plan_id above.
  @Column({ type: 'uuid', nullable: true })
  rate_card_id: string | null;

  // Layer 3: Final rate (after hotel spot discount)
  @Column({ type: 'decimal', precision: 12, scale: 2 })
  final_total: number;

  @Column({ type: 'boolean', default: false })
  has_spot_discount: boolean;

  @Column({ type: 'text', nullable: true })
  spot_discount_reason: string | null;

  // Extra charges breakdown
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  extra_bed_total: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  child_charges_total: number;

  // Hotel payout
  @Column({ type: 'decimal', precision: 12, scale: 2 })
  hotel_payout: number;

  // Per-night breakdown (JSONB)
  @Column({ type: 'jsonb', nullable: true })
  price_breakdown: any;

  // V2 Escrow fields (dormant)
  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  platform_fee: number;

  @Column({ type: 'varchar', length: 20, default: 'direct' })
  settlement_type: string;

  @Column({ type: 'uuid', nullable: true })
  escrow_transaction_id: string | null;

  // ── Status ──
  @Column({ type: 'enum', enum: BookingStatus, default: BookingStatus.HELD })
  status: BookingStatus;

  @Column({ type: 'enum', enum: PaymentStatus, default: PaymentStatus.NOT_REQUIRED })
  payment_status: PaymentStatus;

  // ── Hold system ──
  @Column({ type: 'timestamptz', nullable: true })
  hold_expires_at: Date;

  // ── Timestamps ──
  @Column({ type: 'timestamptz', nullable: true })
  confirmed_at: Date;

  @Column({ type: 'timestamptz', nullable: true })
  cancelled_at: Date;

  @Column({ type: 'text', nullable: true })
  cancellation_reason: string;

  @Column({ type: 'text', nullable: true })
  hotel_notes: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  checked_in_at: Date;

  @Column({ type: 'timestamptz', nullable: true })
  checked_out_at: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
