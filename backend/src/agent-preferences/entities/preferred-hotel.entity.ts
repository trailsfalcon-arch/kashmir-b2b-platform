import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Hotel } from '../../hotels/entities/hotel.entity';

@Entity('agent_preferred_hotels')
@Unique(['agent_id', 'hotel_id'])
export class PreferredHotel {
  @PrimaryGeneratedColumn('uuid')
  id: string;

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

  @Column({ type: 'varchar', length: 100, nullable: true })
  destination: string; // Srinagar, Pahalgam, etc.

  @Column({ type: 'text', nullable: true })
  notes: string; // Agent's private notes about this hotel

  @Column({ type: 'smallint', default: 0 })
  priority: number; // 1 = top preference in that destination

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;
}
