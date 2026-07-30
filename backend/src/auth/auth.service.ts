import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { RegisterDto, LoginDto } from './dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  // ── Register ──
  async register(registerDto: RegisterDto) {
    // Prevent anyone from registering as admin via API
    if (registerDto.role === 'admin') {
      throw new ConflictException('Admin accounts cannot be created via registration');
    }

    const user = await this.usersService.create({
      ...registerDto,
    });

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

  // ── Generate JWT ──
  private generateToken(userId: string, email: string, role: string): string {
    const payload = { sub: userId, email, role };
    return this.jwtService.sign(payload);
  }
}
