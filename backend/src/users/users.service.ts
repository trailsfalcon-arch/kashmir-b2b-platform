import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from './entities/user.entity';
import { CreateUserDto, UpdateUserDto } from './dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  // ── Create new user ──
  async create(createUserDto: CreateUserDto): Promise<User> {
    const existingUser = await this.userRepository.findOne({
      where: { email: createUserDto.email },
    });

    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    const salt = await bcrypt.genSalt(12);
    const password_hash = await bcrypt.hash(createUserDto.password, salt);

    const user = this.userRepository.create({
      name: createUserDto.name,
      email: createUserDto.email,
      phone: createUserDto.phone,
      role: createUserDto.role,
      company_name: createUserDto.company_name,
      gst_number: createUserDto.gst_number,
      address: createUserDto.address,
      city: createUserDto.city,
      state: createUserDto.state,
      agent_type: createUserDto.agent_type,
      home_state: createUserDto.home_state,
      destinations_served: createUserDto.destinations_served,
      subscribed_states: createUserDto.subscribed_states,
      password_hash,
    });

    const savedUser = await this.userRepository.save(user);
    const { password_hash: _, ...userWithoutPassword } = savedUser;
    return userWithoutPassword as User;
  }

  // ── Find user by email (include password for auth) ──
  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { email },
      select: [
        'id',
        'name',
        'email',
        'phone',
        'password_hash',
        'role',
        'company_name',
        'city',
        'state',
        'address',
        'agent_type',
        'home_state',
        'destinations_served',
        'subscribed_states',
        'is_verified',
        'is_active',
        'verification_status',
        'created_at',
      ],
    });
  }

  // ── Find user by ID ──
  async findById(id: string): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  // ── Find all users (Admin) ──
  async findAll(role?: string): Promise<User[]> {
    const query = this.userRepository.createQueryBuilder('user');

    if (role) {
      query.where('user.role = :role', { role });
    }

    return query.orderBy('user.created_at', 'DESC').getMany();
  }

  // ── Update user ──
  async update(id: string, updateUserDto: UpdateUserDto): Promise<User> {
    const user = await this.findById(id);
    Object.assign(user, updateUserDto);
    return this.userRepository.save(user);
  }

  // ── Verify user (Admin action) ──
  async verifyUser(id: string): Promise<User> {
    const user = await this.findById(id);
    user.is_verified = true;
    user.verified_at = new Date();
    return this.userRepository.save(user);
  }

  // ── Update last login timestamp ──
  async updateLastLogin(id: string): Promise<void> {
    await this.userRepository.update(id, { last_login_at: new Date() });
  }

  // ── List verified agents (for hotel preferred agents dropdown) ──
  async findVerifiedAgents(): Promise<Partial<User>[]> {
    return this.userRepository
      .createQueryBuilder('user')
      .where('user.role = :role', { role: 'agent' })
      .andWhere('user.is_verified = true')
      .andWhere('user.is_active = true')
      .select([
        'user.id',
        'user.name',
        'user.email',
        'user.company_name',
        'user.city',
        'user.state',
        'user.agent_type',
        'user.home_state',
      ])
      .orderBy('user.company_name', 'ASC')
      .getMany();
  }

  // ── Change password ──
  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<{ message: string }> {
    // Get user with password hash
    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: ['id', 'password_hash'],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Verify current password
    const isValid = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isValid) {
      throw new BadRequestException('Current password is incorrect');
    }

    const salt = await bcrypt.genSalt(12);
    const newHash = await bcrypt.hash(newPassword, salt);

    await this.userRepository.update(userId, {
      password_hash: newHash,
      password_changed_at: new Date(),
    });

    return { message: 'Password changed successfully' };
  }
}
