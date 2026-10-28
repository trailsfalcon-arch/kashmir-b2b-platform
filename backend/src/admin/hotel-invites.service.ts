import {
  Injectable, Logger, ConflictException, NotFoundException, BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { Repository, DataSource, IsNull, Not } from 'typeorm';
import { randomBytes, createHash } from 'crypto';
import * as bcrypt from 'bcrypt';
import { User } from '../users/entities/user.entity';
import { Hotel } from '../hotels/entities/hotel.entity';
import { UserRole, VerificationStatus, HotelStatus } from '../common/enums';
import { EmailService } from '../email/email.service';
import { InviteHotelDto } from './dto/invite-hotel.dto';

const INVITE_TTL_DAYS = 14;

export const hashToken = (raw: string) =>
  createHash('sha256').update(raw).digest('hex');

@Injectable()
export class HotelInvitesService {
  private readonly logger = new Logger(HotelInvitesService.name);

  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Hotel) private readonly hotelRepo: Repository<Hotel>,
    private readonly dataSource: DataSource,
    private readonly emailService: EmailService,
    private readonly configService: ConfigService,
  ) {}

  private frontendUrl(): string {
    return (
      this.configService.get<string>('app.frontendUrl') ||
      process.env.FRONTEND_URL ||
      'http://localhost:5173'
    ).replace(/\/$/, '');
  }

  /** wa.me needs digits only, with country code and no plus. */
  private waNumber(phone: string): string {
    const digits = phone.replace(/\D/g, '');
    return digits.length === 10 ? `91${digits}` : digits;
  }

  private buildMessage(ownerName: string, hotelName: string, url: string): string {
    return (
      `Hi ${ownerName}, ${hotelName} now has a listing on Zaal, the B2B booking ` +
      `network for Kashmir hospitality.\n\n` +
      `Verified travel agents across India use it to search live availability and ` +
      `book you directly, with your own rates for local and outbound agents.\n\n` +
      `Your listing is already set up. Add your rooms and rates here:\n${url}\n\n` +
      `The link is personal to you and expires in ${INVITE_TTL_DAYS} days.`
    );
  }

  private issueToken() {
    const raw = randomBytes(32).toString('hex');
    const expires = new Date(Date.now() + INVITE_TTL_DAYS * 24 * 60 * 60 * 1000);
    return { raw, hash: hashToken(raw), expires };
  }

  private links(rawToken: string, dto: { owner_name: string; hotel_name: string; owner_phone: string }) {
    const invite_url = `${this.frontendUrl()}/invite/${rawToken}`;
    const message = this.buildMessage(dto.owner_name, dto.hotel_name, invite_url);
    return {
      invite_url,
      whatsapp_message: message,
      whatsapp_url: `https://wa.me/${this.waNumber(dto.owner_phone)}?text=${encodeURIComponent(message)}`,
    };
  }

  // ═══════════════════════════════════════════
  // CREATE: property + owner account + invite
  // ═══════════════════════════════════════════
  async invite(adminId: string, dto: InviteHotelDto) {
    const existing = await this.userRepo.findOne({ where: { email: dto.owner_email } });
    if (existing) {
      throw new ConflictException(
        'That email already has an account. Use resend if you want a fresh invite link.',
      );
    }

    const { raw, hash, expires } = this.issueToken();
    const markVerified = dto.mark_verified !== false;

    // password_hash is NOT NULL, so seed an unguessable value. The account
    // cannot be logged into until the invite is accepted and a real password set.
    const placeholderPassword = await bcrypt.hash(randomBytes(32).toString('hex'), 12);

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const user = queryRunner.manager.create(User, {
        name: dto.owner_name,
        email: dto.owner_email,
        phone: dto.owner_phone,
        password_hash: placeholderPassword,
        role: UserRole.HOTEL,
        company_name: dto.hotel_name,
        city: dto.city,
        is_verified: markVerified,
        verification_status: markVerified
          ? VerificationStatus.APPROVED
          : VerificationStatus.NOT_SUBMITTED,
        verification_notes: markVerified
          ? 'Onboarded directly by the Zaal team. Documents still to be collected.'
          : undefined,
        verified_at: markVerified ? new Date() : undefined,
        invite_token_hash: hash,
        invite_expires_at: expires,
        invited_at: new Date(),
        invited_by: adminId,
      });
      const savedUser = await queryRunner.manager.save(user);

      const slug = dto.hotel_name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

      const hotel = queryRunner.manager.create(Hotel, {
        user_id: savedUser.id,
        hotel_name: dto.hotel_name,
        slug: `${slug}-${Date.now()}`,
        city: dto.city,
        area: dto.area ?? undefined,
        address: dto.address || dto.city,
        market_category: dto.market_category ?? undefined,
        accommodation_type: dto.accommodation_type ?? undefined,
        contact_email: dto.owner_email,
        contact_phone: dto.owner_phone,
        // Not discoverable until the owner takes it over and adds rates,
        // so agents never see a listing they cannot book.
        status: HotelStatus.INACTIVE,
      });
      const savedHotel = await queryRunner.manager.save(hotel);

      await queryRunner.commitTransaction();

      const links = this.links(raw, dto);
      this.sendInviteEmail(dto.owner_email, dto.owner_name, dto.hotel_name, links.invite_url);

      return {
        message: 'Invite created',
        hotel: { id: savedHotel.id, hotel_name: savedHotel.hotel_name, city: savedHotel.city },
        user: { id: savedUser.id, name: savedUser.name, email: savedUser.email, phone: savedUser.phone },
        expires_at: expires,
        ...links,
      };
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  // ═══════════════════════════════════════════
  // RESEND: rotate the token, return fresh links
  // ═══════════════════════════════════════════
  async resend(userId: string) {
    const user = await this.userRepo.findOne({ where: { id: userId, role: UserRole.HOTEL } });
    if (!user) throw new NotFoundException('Hotel user not found');
    if (user.invite_accepted_at) {
      throw new BadRequestException('This invite has already been accepted');
    }

    const hotel = await this.hotelRepo.findOne({ where: { user_id: user.id } });
    const { raw, hash, expires } = this.issueToken();

    await this.userRepo.update(user.id, {
      invite_token_hash: hash,
      invite_expires_at: expires,
      invited_at: new Date(),
    });

    const dto = {
      owner_name: user.name,
      hotel_name: hotel?.hotel_name || user.company_name || 'your property',
      owner_phone: user.phone,
    };
    const links = this.links(raw, dto);
    this.sendInviteEmail(user.email, user.name, dto.hotel_name, links.invite_url);

    return { message: 'Invite link regenerated', expires_at: expires, ...links };
  }

  async revoke(userId: string) {
    const user = await this.userRepo.findOne({ where: { id: userId, role: UserRole.HOTEL } });
    if (!user) throw new NotFoundException('Hotel user not found');
    if (user.invite_accepted_at) {
      throw new BadRequestException('This invite has already been accepted');
    }
    await this.userRepo.update(user.id, { invite_token_hash: null, invite_expires_at: null });
    return { message: 'Invite revoked' };
  }

  // ═══════════════════════════════════════════
  // LIST: pipeline view for ops
  // ═══════════════════════════════════════════
  async list(status?: 'pending' | 'accepted') {
    const qb = this.userRepo
      .createQueryBuilder('u')
      .where('u.role = :role', { role: UserRole.HOTEL })
      .andWhere('u.invited_at IS NOT NULL')
      .orderBy('u.invited_at', 'DESC');

    if (status === 'pending') qb.andWhere('u.invite_accepted_at IS NULL');
    if (status === 'accepted') qb.andWhere('u.invite_accepted_at IS NOT NULL');

    const users = await qb.getMany();
    if (users.length === 0) return { count: 0, invites: [] };

    const hotels = await this.hotelRepo.find({
      where: users.map((u) => ({ user_id: u.id })),
    });
    const byUser = new Map(hotels.map((h) => [h.user_id, h]));
    const now = Date.now();

    return {
      count: users.length,
      invites: users.map((u) => {
        const hotel = byUser.get(u.id);
        const expired = !!u.invite_expires_at && u.invite_expires_at.getTime() < now;
        return {
          user_id: u.id,
          hotel_id: hotel?.id ?? null,
          hotel_name: hotel?.hotel_name ?? u.company_name,
          city: hotel?.city ?? u.city,
          hotel_status: hotel?.status ?? null,
          owner_name: u.name,
          owner_email: u.email,
          owner_phone: u.phone,
          // rebuilding a wa.me link needs no token, ops can still nudge them
          whatsapp_url: `https://wa.me/${this.waNumber(u.phone)}`,
          invited_at: u.invited_at,
          expires_at: u.invite_expires_at,
          accepted_at: u.invite_accepted_at,
          state: u.invite_accepted_at ? 'accepted' : expired ? 'expired' : 'pending',
        };
      }),
    };
  }

  private sendInviteEmail(to: string, ownerName: string, hotelName: string, url: string) {
    const html = `
      <div style="font-family:system-ui,-apple-system,sans-serif;max-width:520px;margin:0 auto;color:#0a1d37">
        <h2 style="font-family:Georgia,serif;color:#0a1d37;margin-bottom:4px">Your listing is ready</h2>
        <p style="color:#6e675f;font-size:14px;line-height:1.6">
          Hi ${ownerName}, we have set up a listing for <strong>${hotelName}</strong> on Zaal,
          the B2B booking network for Kashmir hospitality.
        </p>
        <p style="color:#6e675f;font-size:14px;line-height:1.6">
          Verified travel agents across India use Zaal to search live availability and book
          directly, with separate rates for local and outbound agents.
        </p>
        <p style="margin:26px 0">
          <a href="${url}" style="background:#0a1d37;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:600;font-size:14px">
            Set up your account
          </a>
        </p>
        <p style="color:#9e9488;font-size:12px">
          This link is personal to you and expires in ${INVITE_TTL_DAYS} days.
        </p>
      </div>`;
    this.emailService
      .send(to, `${hotelName} is listed on Zaal`, html)
      .catch((e) => this.logger.warn(`Invite email to ${to} failed: ${e.message}`));
  }
}
