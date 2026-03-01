import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
} from 'typeorm';
import { RoomType } from '../../room-types/entities/room-type.entity';

@Entity('inventory')
@Unique(['room_type_id', 'date']) // One row per room type per date
export class Inventory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  room_type_id: string;

  @ManyToOne(() => RoomType)
  @JoinColumn({ name: 'room_type_id' })
  room_type: RoomType;

  @Column({ type: 'date' })
  date: string;

  @Column({ type: 'int' })
  available_rooms: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  price_override: number; // NULL = use base_price from room_type

  @Column({ type: 'boolean', default: false })
  is_closed: boolean; // Stop-sell for this date

  @Column({ type: 'smallint', default: 1 })
  min_nights: number;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
