import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, ManyToOne, JoinColumn, Unique,
} from 'typeorm';
import { Booking } from '../../bookings/entities/booking.entity';

@Entity('agent_ratings')
@Unique(['booking_id']) // one rating per booking
export class AgentRating {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  booking_id: string;

  @ManyToOne(() => Booking, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'booking_id' })
  booking: Booking;

  @Column({ type: 'uuid' })
  hotel_id: string;

  @Column({ type: 'uuid' })
  agent_id: string;

  // ═══ Rating dimensions (1-5 each) ═══

  // Did the agent pay or confirm on time?
  @Column({ type: 'smallint' })
  rating_payment: number;

  // Quality of guests sent — behaviour, requirements accuracy
  @Column({ type: 'smallint' })
  rating_guest_quality: number;

  // Communication — responsiveness, clarity, professionalism
  @Column({ type: 'smallint' })
  rating_communication: number;

  // Booking accuracy — correct dates, rooms, requirements
  @Column({ type: 'smallint' })
  rating_booking_accuracy: number;

  // Computed overall (average of above 4)
  @Column({ type: 'decimal', precision: 3, scale: 2 })
  rating_overall: number;

  @Column({ type: 'text', nullable: true })
  comments: string | null;

  // Internal flag — low-rated agents surface to admin
  @Column({ type: 'boolean', default: false })
  flagged: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;
}
