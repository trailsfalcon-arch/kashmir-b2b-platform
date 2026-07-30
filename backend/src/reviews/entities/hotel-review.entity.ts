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
import { Hotel } from '../../hotels/entities/hotel.entity';

@Entity('hotel_reviews')
@Unique(['booking_id'])
export class HotelReview {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  hotel_id: string;

  @ManyToOne(() => Hotel, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'hotel_id' })
  hotel: Hotel;

  @Column({ type: 'uuid' })
  agent_id: string;

  @Column({ type: 'uuid' })
  booking_id: string;

  // ── Rating fields (1-5 scale) ──

  @Column({ type: 'smallint' })
  rating_overall: number;

  @Column({ type: 'smallint' })
  rating_cleanliness: number;

  @Column({ type: 'smallint' })
  rating_service: number;

  @Column({ type: 'smallint' })
  rating_amenity_accuracy: number;

  @Column({ type: 'smallint' })
  rating_value: number;

  @Column({ type: 'smallint' })
  rating_location: number;

  // ── Amenity verification ──
  // Agent confirms which claimed amenities actually existed
  @Column({ type: 'jsonb', nullable: true, default: null })
  confirmed_amenities: string[] | null;

  // Amenities that were claimed but missing
  @Column({ type: 'jsonb', nullable: true, default: null })
  missing_amenities: string[] | null;

  @Column({ type: 'text', nullable: true })
  comments: string;

  @Column({ type: 'boolean', default: false })
  flagged: boolean;

  @Column({ type: 'text', nullable: true })
  flag_reason: string;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
