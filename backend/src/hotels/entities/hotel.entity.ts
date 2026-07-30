import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { HotelStatus } from '../../common/enums';

@Entity('hotels')
export class Hotel {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  user_id: string;

  @OneToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'varchar', length: 255 })
  hotel_name: string;

  @Column({ type: 'varchar', length: 255, unique: true, nullable: true })
  slug: string;

  @Column({ type: 'varchar', length: 100 })
  city: string;

  @Column({ type: 'varchar', length: 150, nullable: true })
  area: string;

  @Column({ type: 'text' })
  address: string;

  @Column({ type: 'decimal', precision: 10, scale: 8, nullable: true })
  latitude: number;

  @Column({ type: 'decimal', precision: 11, scale: 8, nullable: true })
  longitude: number;

  @Column({ type: 'smallint', default: 0 })
  star_rating: number;

  // ═══ Accommodation Type (what the property physically IS) ═══
  // hotel, resort, houseboat, shikara, camp, guesthouse,
  // homestay, villa, heritage, boutique, hostel
  @Column({ type: 'varchar', length: 50, nullable: true })
  accommodation_type: string;

  // ═══ Track 1: Market Category (PRIMARY — mandatory, locks on first save) ═══
  // Pricing tier only: budget, standard, deluxe, premium, luxury
  // Heritage and Boutique removed — they are accommodation types
  @Column({ type: 'varchar', length: 30, nullable: true })
  market_category: string;

  @Column({ type: 'boolean', default: false })
  market_category_locked: boolean;

  // ═══ Track 2: HRACC Classification (OPTIONAL — credibility badge) ═══
  // Full: one_star, two_star, three_star, three_star_deluxe, etc.
  @Column({ type: 'varchar', length: 50, nullable: true })
  hotel_category: string;

  @Column({ type: 'boolean', default: false })
  hracc_verified: boolean;

  @Column({ type: 'varchar', length: 30, nullable: true })
  platform_category: string;

  // Category lock — for HRACC track, admin can lock after verification
  @Column({ type: 'boolean', default: false })
  category_locked: boolean;

  @Column({ type: 'varchar', length: 50, nullable: true })
  approved_category: string;

  @Column({ type: 'timestamptz', nullable: true })
  category_approved_at: Date;

  @Column({ type: 'boolean', default: false })
  star_rating_verified: boolean;

  @Column({ type: 'boolean', default: false })
  geo_verified: boolean;

  @Column({ type: 'simple-array', nullable: true })
  geo_verification_photos: string[];

  // ═══ Verification Documents (NOC/License uploads — admin review only) ═══
  // Stored as JSONB array: [{ type, label, url, public_id, uploaded_at }]
  // Never exposed to agents — only admin can see these
  @Column({ type: 'jsonb', nullable: true, default: null })
  verification_documents: Array<{
    type: string;
    label: string;
    url: string;
    public_id: string;
    uploaded_at: string;
  }> | null;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'simple-array', nullable: true })
  amenities: string[];

  @Column({ type: 'varchar', length: 20, nullable: true })
  contact_phone: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  contact_email: string;

  @Column({ type: 'time', default: '14:00' })
  check_in_time: string;

  @Column({ type: 'time', default: '11:00' })
  check_out_time: string;

  @Column({ type: 'text', nullable: true })
  cancellation_policy: string;

  @Column({ type: 'text', nullable: true })
  child_policy: string;

  @Column({ type: 'text', nullable: true })
  pet_policy: string;

  @Column({ type: 'text', nullable: true })
  cover_image_url: string;

  @Column({ type: 'simple-array', nullable: true })
  images: string[];

  @Column({ type: 'simple-array', nullable: true })
  videos: string[];

  @Column({ type: 'enum', enum: HotelStatus, default: HotelStatus.ACTIVE })
  status: HotelStatus;

  @Column({ type: 'varchar', length: 100, nullable: true })
  state: string;

  @Column({ type: 'boolean', default: false })
  outbound_visible: boolean;

  @Column({ type: 'boolean', default: false })
  is_featured: boolean;

  // ═══ Preferred Agents ═══
  // Hotel-curated list of trusted agents — stored as array of agent user IDs
  // These agents get: (1) better rates via auto rate plan, (2) priority queue
  @Column({ type: 'jsonb', nullable: true, default: null })
  preferred_agents: string[] | null;

  // ═══ Agents Choice — admin-toggled badge ═══
  // Awarded to hotels consistently trusted by agents with their clients.
  // Future: auto-computed from booking volume (3+ unique agents, 5+ confirmed bookings)
  @Column({ type: 'boolean', default: false })
  agents_choice: boolean;

  // ═══ Property Information ═══

  @Column({ type: 'int', nullable: true })
  total_rooms: number;

  @Column({ type: 'int', nullable: true })
  total_floors: number;

  @Column({ type: 'int', nullable: true })
  year_established: number;

  @Column({ type: 'int', nullable: true })
  parking_capacity: number;

  // ═══ Accessibility ═══

  @Column({ type: 'boolean', default: false })
  has_lift: boolean;

  @Column({ type: 'boolean', default: false })
  has_wheelchair_access: boolean;

  @Column({ type: 'boolean', default: false })
  has_ramp: boolean;

  @Column({ type: 'int', nullable: true, default: 0 })
  accessible_rooms: number;

  // ═══ Structured Amenities (JSONB) ═══
  @Column({ type: 'jsonb', nullable: true, default: null })
  amenities_structured: Record<string, string[]> | null;

  // ═══ Platform Assessment ═══

  @Column({ type: 'decimal', precision: 3, scale: 1, nullable: true, default: null })
  platform_score: number;

  @Column({ type: 'jsonb', nullable: true, default: null })
  platform_score_breakdown: Record<string, number> | null;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
