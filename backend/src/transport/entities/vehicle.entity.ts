import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn,
  ManyToOne, JoinColumn, Index,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { VehicleType, VehicleAvailability } from '../../common/enums';

/**
 * A vehicle in a transporter's fleet, with the driver assigned to it.
 * Availability lives here rather than on the driver because a transporter can
 * run several vehicles with different drivers and different day-to-day status.
 */
@Entity('vehicles')
@Index(['transporter_id', 'availability'])
export class Vehicle {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  transporter_id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'transporter_id' })
  transporter: User;

  // ── Vehicle ──
  @Column({ type: 'enum', enum: VehicleType })
  vehicle_type: VehicleType;

  @Column({ type: 'varchar', length: 120 })
  make_model: string;                 // "Toyota Innova Crysta"

  @Column({ type: 'varchar', length: 20, unique: true })
  registration_number: string;        // JK01AB1234

  @Column({ type: 'smallint', default: 4 })
  seats: number;

  @Column({ type: 'boolean', default: true })
  has_ac: boolean;

  @Column({ type: 'smallint', nullable: true })
  year: number | null;

  @Column({ type: 'simple-array', nullable: true })
  photos: string[] | null;

  // ── Driver ──
  @Column({ type: 'varchar', length: 150 })
  driver_name: string;

  @Column({ type: 'varchar', length: 20 })
  driver_phone: string;

  @Column({ type: 'varchar', length: 40, nullable: true })
  driver_licence_number: string | null;

  // ── Day-to-day status, set by the transporter or driver ──
  @Column({ type: 'enum', enum: VehicleAvailability, default: VehicleAvailability.OFF_DUTY })
  availability: VehicleAvailability;

  /** Coarse location: the town the vehicle is currently based in. No GPS. */
  @Column({ type: 'varchar', length: 100, nullable: true })
  current_base: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  availability_updated_at: Date | null;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
