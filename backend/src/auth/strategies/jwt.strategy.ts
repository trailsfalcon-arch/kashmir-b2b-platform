import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../../users/users.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('jwt.secret'),
    });
  }

  async validate(payload: { sub: string; email: string; role: string; iat?: number }) {
    let user;
    try {
      user = await this.usersService.findById(payload.sub);
    } catch {
      throw new UnauthorizedException('Invalid or deactivated account');
    }

    if (!user || !user.is_active) {
      throw new UnauthorizedException('Invalid or deactivated account');
    }

    if (
      user.password_changed_at &&
      payload.iat &&
      payload.iat * 1000 < new Date(user.password_changed_at).getTime()
    ) {
      throw new UnauthorizedException('Session expired. Please sign in again.');
    }

    return {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      is_verified: user.is_verified,
      verification_status: user.verification_status,
      agent_type: user.agent_type,
    };
  }
}
