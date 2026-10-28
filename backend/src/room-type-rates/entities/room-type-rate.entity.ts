import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { RoomType } from '../../room-types/entities/room-type.entity';
import { MealPlan } from '../../common/enums';

export enum RateType {
  LOCAL = 'local',
  OUTBOUND = 'outbound',
  /**
   * Published walk-in / public rate. Display only: it is shown to agents so
   * they can see their margin, and must never be selected as a booking rate.
   * Booking always prices off the agent's own tier (local or outbound).
   */
  RACK = 'rack',
}

/** The tiers an agent can actually be charged at. Excludes RACK by design. */
export const BOOKABLE_RATE_TYPES: RateType[] = [RateType.LOCAL, RateType.OUTBOUND];

// One row per room type × meal plan × rate type × validity period
// Deluxe Room × CP × local = local DMC rates
// Deluxe Room × CP × outbound = outbound agent rates
// Deluxe Room × CP × rack = published rate, shown for margin comparison
@Entity('room_type_rates')
@Index(['room_type_id', 'meal_plan', 'rate_type'])
export class RoomTypeRate {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  room_type_id: string;

  @ManyToOne(() => RoomType, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'room_type_id' })
  room_type: RoomType;

  @Column({ type: 'enum', enum: MealPlan })
  meal_plan: MealPlan;

  @Column({
    type: 'enum',
    enum: RateType,
    default: RateType.LOCAL,
  })
  rate_type: RateType;

  // ═══ Validity period ═══
  // Both nullable — null means no restriction on that bound
  // null valid_from = valid from the beginning of time
  // null valid_to   = valid indefinitely (open-ended)
  @Column({ type: 'date', nullable: true, default: null })
  valid_from: string | null;

  @Column({ type: 'date', nullable: true, default: null })
  valid_to: string | null;

  // ═══ Occupancy rates ═══

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  single_rate: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  double_rate: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  triple_rate: number | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  quad_rate: number | null;

  // ═══ Additional charges ═══

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  extra_bed_charge: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  child_with_bed_rate: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  child_no_bed_rate: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  infant_rate: number;

  // ═══ Availability flags ═══

  @Column({ type: 'boolean', default: true })
  single_available: boolean;

  @Column({ type: 'boolean', default: true })
  double_available: boolean;

  @Column({ type: 'boolean', default: false })
  triple_available: boolean;

  @Column({ type: 'boolean', default: false })
  quad_available: boolean;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
