import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PlatformSetting } from './entities/platform-setting.entity';

@Injectable()
export class PlatformSettingsService implements OnModuleInit {
  constructor(
    @InjectRepository(PlatformSetting)
    private readonly settingsRepo: Repository<PlatformSetting>,
  ) {}

  async onModuleInit() {
    const count = await this.settingsRepo.count();
    if (count === 0) {
      await this.seedDefaults();
    }
  }

  private async seedDefaults() {
    const defaults = [
      // V2 Escrow settings (dormant in V1)
      { key: 'escrow_enabled', value: 'false', data_type: 'boolean', category: 'pricing', description: 'Enable escrow payment system (V2)' },
      { key: 'platform_fee_percent', value: '0', data_type: 'number', category: 'pricing', description: 'Platform fee percentage when escrow enabled (V2)' },
      { key: 'platform_fee_flat', value: '0', data_type: 'number', category: 'pricing', description: 'Flat platform fee per booking in INR (V2)' },
      { key: 'escrow_release_on', value: 'checkout', data_type: 'string', category: 'pricing', description: 'When to release escrow funds (V2)' },
      { key: 'cancellation_fee_percent', value: '0', data_type: 'number', category: 'pricing', description: 'Cancellation fee percentage (V2)' },

      // Booking settings
      { key: 'hold_duration_minutes', value: '120', data_type: 'number', category: 'booking', description: 'How long rooms are held before auto-release' },
      { key: 'max_hold_per_agent', value: '5', data_type: 'number', category: 'booking', description: 'Maximum active holds per agent' },
      { key: 'auto_confirm_booking', value: 'false', data_type: 'boolean', category: 'booking', description: 'Auto-confirm bookings without hotel approval' },
      { key: 'max_advance_booking_days', value: '365', data_type: 'number', category: 'booking', description: 'How far in advance can bookings be made' },
      { key: 'free_cancel_hours_before', value: '48', data_type: 'number', category: 'booking', description: 'Free cancellation window hours before check-in' },

      // Platform settings
      { key: 'platform_name', value: 'Kashmir B2B Platform', data_type: 'string', category: 'platform', description: 'Platform display name' },
      { key: 'support_phone', value: '+919906000000', data_type: 'string', category: 'platform', description: 'Platform support phone' },
      { key: 'support_email', value: 'support@kashmirb2b.com', data_type: 'string', category: 'platform', description: 'Platform support email' },
      { key: 'booking_prefix', value: 'KBB', data_type: 'string', category: 'platform', description: 'Prefix for booking reference numbers' },
    ];

    for (const setting of defaults) {
      await this.settingsRepo.save(this.settingsRepo.create(setting));
    }
  }

  async get(key: string): Promise<any> {
    const setting = await this.settingsRepo.findOne({ where: { key } });
    if (!setting) return null;

    switch (setting.data_type) {
      case 'number': return parseFloat(setting.value);
      case 'boolean': return setting.value === 'true';
      case 'json': return JSON.parse(setting.value);
      default: return setting.value;
    }
  }

  async getAll(): Promise<PlatformSetting[]> {
    return this.settingsRepo.find({ order: { category: 'ASC', key: 'ASC' } });
  }

  async getByCategory(category: string): Promise<PlatformSetting[]> {
    return this.settingsRepo.find({ where: { category }, order: { key: 'ASC' } });
  }

  async update(key: string, value: string): Promise<PlatformSetting> {
    const setting = await this.settingsRepo.findOne({ where: { key } });
    if (!setting) throw new NotFoundException(`Setting '${key}' not found`);
    setting.value = value;
    return this.settingsRepo.save(setting);
  }

  async getBookingConfig() {
    return {
      hold_duration_minutes: await this.get('hold_duration_minutes') ?? 120,
      max_hold_per_agent: await this.get('max_hold_per_agent') ?? 5,
      auto_confirm_booking: await this.get('auto_confirm_booking') ?? false,
      max_advance_booking_days: await this.get('max_advance_booking_days') ?? 365,
      free_cancel_hours_before: await this.get('free_cancel_hours_before') ?? 48,
    };
  }

  async isEscrowEnabled(): Promise<boolean> {
    return (await this.get('escrow_enabled')) ?? false;
  }
}
