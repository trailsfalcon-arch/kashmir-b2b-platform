import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  NotFoundException,
  GoneException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes } from 'crypto';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { User } from '../users/entities/user.entity';
import { Hotel } from '../hotels/entities/hotel.entity';
import { RegisterDto, LoginDto, AcceptInviteDto } from './dto';
import { UserRole, HotelStatus } from '../common/enums';
import { EmailService } from '../email/email.service';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Hotel) private readonly hotelRepo: Repository<Hotel>,
    private readonly emailService: EmailService,
    private readonly configService: ConfigService,
  ) {}

  // ═══════════════════════════════════════════
  // INVITE ONBOARDING
  // Tokens are compared by SHA-256 so the raw value is never stored.
  // ═══════════════════════════════════════════
  private async findByInviteToken(token: string): Promise<User> {
    const hash = createHash('sha256').update(token || '').digest('hex');

    const user = await this.userRepo
      .createQueryBuilder('u')
      .addSelect('u.invite_token_hash')
      .where('u.invite_token_hash = :hash', { hash })
      .getOne();

    if (!user) throw new NotFoundException('This invite link is not valid');
    if (user.invite_accepted_at) {
      throw new GoneException('This invite has already been used. Sign in instead.');
    }
    if (user.invite_expires_at && user.invite_expires_at < new Date()) {
      throw new GoneException('This invite link has expired. Ask the Zaal team to resend it.');
    }
    return user;
  }

  /** Public preview so the accept page can greet them by property name. */
  async getInvite(token: string) {
    const user = await this.findByInviteToken(token);
    const hotel = await this.hotelRepo.findOne({ where: { user_id: user.id } });
    return {
      owner_name: user.name,
      email: user.email,
      hotel_name: hotel?.hotel_name || user.company_name,
      city: hotel?.city || user.city,
      expires_at: user.invite_expires_at,
    };
  }

  /** Sets the real password, burns the token, and signs them straight in. */
  async acceptInvite(token: string, dto: AcceptInviteDto) {
    const user = await this.findByInviteToken(token);

    const salt = await bcrypt.genSalt(12);
    const password_hash = await bcrypt.hash(dto.password, salt);

    await this.userRepo.update(user.id, {
      password_hash,
      invite_token_hash: null,
      invite_expires_at: null,
      invite_accepted_at: new Date(),
      last_login_at: new Date(),
    });

    const fresh = await this.usersService.findById(user.id);
    const accessToken = this.generateToken(fresh.id, fresh.email, fresh.role);

    return {
      message: 'Welcome to Zaal',
      user: {
        id: fresh.id,
        name: fresh.name,
        email: fresh.email,
        phone: fresh.phone,
        role: fresh.role,
        company_name: fresh.company_name,
        city: fresh.city,
        state: fresh.state,
        verification_status: fresh.verification_status,
        is_verified: fresh.is_verified,
        created_at: fresh.created_at,
      },
      access_token: accessToken,
    };
  }

  // ── Register ──
  async register(registerDto: RegisterDto) {
    if (registerDto.role === UserRole.ADMIN) {
      throw new ConflictException('Admin accounts cannot be created via registration');
    }

    const user = await this.usersService.create({
      ...registerDto,
    });

    if (user.role === UserRole.HOTEL) {
      const existingHotel = await this.hotelRepo.findOne({ where: { user_id: user.id } });
      if (!existingHotel) {
        const slug = (registerDto.company_name || registerDto.name)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');
        const star = Number(registerDto.hotel_star_rating);
        await this.hotelRepo.save(
          this.hotelRepo.create({
            user_id: user.id,
            hotel_name: registerDto.company_name || registerDto.name,
            slug: `${slug}-${Date.now()}`,
            city: registerDto.city || 'Srinagar',
            area: registerDto.hotel_area || undefined,
            address: registerDto.address || registerDto.city || 'Kashmir',
            star_rating: Number.isFinite(star) ? star : 0,
            contact_phone: registerDto.reservation_phone || registerDto.phone,
            contact_email: registerDto.reservation_email || registerDto.email,
            status: HotelStatus.INACTIVE,
            outbound_visible: true,
          }),
        );
      }
    }

    const token = this.generateToken(user.id, user.email, user.role);

    return {
      message: 'Registration successful. Account pending verification.',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        company_name: user.company_name,
        city: user.city,
        state: user.state,
        address: user.address,
        agent_type: user.agent_type,
        home_state: user.home_state,
        destinations_served: user.destinations_served,
        subscribed_states: user.subscribed_states,
        verification_status: user.verification_status,
        is_verified: user.is_verified,
        created_at: user.created_at,
      },
      access_token: token,
    };
  }

  // ── Login ──
  async login(loginDto: LoginDto) {
    const user = await this.usersService.findByEmail(loginDto.email);

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!user.is_active) {
      throw new UnauthorizedException('Account is deactivated');
    }

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.password_hash,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Update last login
    await this.usersService.updateLastLogin(user.id);

    const token = this.generateToken(user.id, user.email, user.role);

    return {
      message: 'Login successful',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        company_name: user.company_name,
        city: user.city,
        state: user.state,
        address: user.address,
        agent_type: user.agent_type,
        home_state: user.home_state,
        destinations_served: user.destinations_served,
        subscribed_states: user.subscribed_states,
        verification_status: user.verification_status,
        is_verified: user.is_verified,
        created_at: user.created_at,
      },
      access_token: token,
    };
  }

  async getProfile(userId: string) {
    const user = await this.usersService.findById(userId);
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      company_name: user.company_name,
      city: user.city,
      state: user.state,
      address: user.address,
      agent_type: user.agent_type,
      home_state: user.home_state,
      destinations_served: user.destinations_served,
      subscribed_states: user.subscribed_states,
      verification_status: user.verification_status,
      is_verified: user.is_verified,
      created_at: user.created_at,
    };
  }

  async forgotPassword(email: string): Promise<{ message: string }> {
    const message = 'If that email is registered, a reset link has been sent.';
    const user = await this.userRepo.findOne({ where: { email } });
    if (!user || !user.is_active) return { message };

    const raw = randomBytes(32).toString('hex');
    const hash = createHash('sha256').update(raw).digest('hex');
    const expires = new Date(Date.now() + 60 * 60 * 1000);

    await this.userRepo.update(user.id, {
      password_reset_token_hash: hash,
      password_reset_expires_at: expires,
    });

    const frontend =
      this.configService.get<string>('app.frontendUrl') || 'http://localhost:5173';
    const url = `${frontend}/reset-password/${raw}`;
    await this.emailService.sendPasswordReset(user.email, user.name, url);
    return { message };
  }

  async resetPassword(token: string, password: string): Promise<{ message: string }> {
    const hash = createHash('sha256').update(token || '').digest('hex');
    const user = await this.userRepo
      .createQueryBuilder('u')
      .addSelect('u.password_reset_token_hash')
      .where('u.password_reset_token_hash = :hash', { hash })
      .getOne();

    if (!user) throw new BadRequestException('This reset link is not valid');
    if (!user.password_reset_expires_at || user.password_reset_expires_at < new Date()) {
      throw new GoneException('This reset link has expired. Request a new one.');
    }

    const salt = await bcrypt.genSalt(12);
    const password_hash = await bcrypt.hash(password, salt);
    await this.userRepo.update(user.id, {
      password_hash,
      password_changed_at: new Date(),
      password_reset_token_hash: null,
      password_reset_expires_at: null,
    });

    return { message: 'Password updated. Sign in with your new password.' };
  }

  // ── Generate JWT ──
  private generateToken(userId: string, email: string, role: string): string {
    const payload = { sub: userId, email, role };
    return this.jwtService.sign(payload);
  }
}
