import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  OneToMany,
} from 'typeorm';
import { UserRole, VerificationStatus } from '../../common/enums';

export enum AgentType {
  LOCAL = 'local',
  OUTBOUND = 'outbound',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 20 })
  phone: string;

  @Column({ type: 'text', select: false })
  password_hash: string;

  @Column({ type: 'enum', enum: UserRole })
  role: UserRole;

  @Column({ type: 'varchar', length: 255, nullable: true })
  company_name: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  gst_number: string;

  @Column({ type: 'text', nullable: true })
  address: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  city: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  state: string;

  // ── Agent-specific fields ──
  @Column({
    type: 'enum',
    enum: AgentType,
    nullable: true,
  })
  agent_type: AgentType;

  @Column({ type: 'varchar', length: 100, nullable: true })
  home_state: string;

  @Column({ type: 'simple-array', nullable: true })
  destinations_served: string[];

  @Column({ type: 'simple-array', nullable: true })
  subscribed_states: string[];

  @Column({ type: 'smallint', default: 3 })
  agent_tier: number; // 1=Preferred, 2=Local/DMC, 3=Outbound/Standard

  // ── Common fields ──
  @Column({ type: 'boolean', default: false })
  is_verified: boolean;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @Column({
    type: 'enum',
    enum: VerificationStatus,
    default: VerificationStatus.NOT_SUBMITTED,
  })
  verification_status: VerificationStatus;

  @Column({ type: 'text', nullable: true })
  verification_notes: string;

  @Column({ type: 'timestamptz', nullable: true })
  verified_at: Date;

  @Column({ type: 'timestamptz', nullable: true })
  last_login_at: Date;

  // ── Invite onboarding ──
  // Admin creates the property after a call or visit, then sends the owner a
  // link. Only the SHA-256 of the token is stored, so a database leak does not
  // hand out working invite links.
  @Column({ type: 'varchar', length: 64, nullable: true, select: false })
  invite_token_hash: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  invite_expires_at: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  invited_at: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  invite_accepted_at: Date | null;

  @Column({ type: 'uuid', nullable: true })
  invited_by: string | null;

  // Tokens issued before this timestamp are rejected (password change / reset).
  @Column({ type: 'timestamptz', nullable: true })
  password_changed_at: Date | null;

  @Column({ type: 'varchar', length: 64, nullable: true, select: false })
  password_reset_token_hash: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  password_reset_expires_at: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updated_at: Date;
}
