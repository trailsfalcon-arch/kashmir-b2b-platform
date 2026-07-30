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
import { User } from '../../users/entities/user.entity';
import { Hotel } from '../../hotels/entities/hotel.entity';
import { RoomType } from '../../room-types/entities/room-type.entity';
import { RateType } from '../../common/enums';

@Entity('agent_rate_plans')
@Unique(['hotel_id', 'agent_id', 'room_type_id'])
export class AgentRatePlan {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // Which hotel is offering the rate
  @Column({ type: 'uuid' })
  hotel_id: string;

  @ManyToOne(() => Hotel)
  @JoinColumn({ name: 'hotel_id' })
  hotel: Hotel;

  // Which agent gets the rate
  @Column({ type: 'uuid' })
  agent_id: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'agent_id' })
  agent: User;

  // Which room type (NULL = all room types in this hotel)
  @Column({ type: 'uuid', nullable: true })
  room_type_id: string | null;

  @ManyToOne(() => RoomType, { nullable: true })
  @JoinColumn({ name: 'room_type_id' })
  room_type: RoomType;

  // Rate type: discount off standard rate OR a fixed flat rate
  @Column({ type: 'enum', enum: RateType })
  rate_type: RateType;

  // If discount_percent: e.g. 25 means 25% off standard rate
  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0 })
  discount_percent: number;

  // If flat_rate: fixed price per room per night
  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  flat_rate: number | null;

  // Validity period
  @Column({ type: 'date', nullable: true })
  valid_from: string | null;

  @Column({ type: 'date', nullable: true })
  valid_to: string | null;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  // Hotel's internal notes about this agent
  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
