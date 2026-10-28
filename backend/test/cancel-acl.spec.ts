import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { ForbiddenException } from '@nestjs/common';
import { BookingsService } from '../src/bookings/bookings.service';
import { Booking } from '../src/bookings/entities/booking.entity';
import { Inventory } from '../src/inventory/entities/inventory.entity';
import { RoomType } from '../src/room-types/entities/room-type.entity';
import { Hotel } from '../src/hotels/entities/hotel.entity';
import { User } from '../src/users/entities/user.entity';
import { BookingStatus } from '../src/common/enums';
import { PlatformSettingsService } from '../src/platform-settings/platform-settings.service';
import { AgentRatePlansService } from '../src/agent-rate-plans/agent-rate-plans.service';
import { RoomTypeRatesService } from '../src/room-type-rates/room-type-rates.service';
import { NotificationsService } from '../src/notifications/notifications.service';

describe('BookingsService cancel ACL', () => {
  let service: BookingsService;
  const booking = {
    id: 'b1',
    agent_id: 'agent-1',
    hotel: { user_id: 'hotel-1' },
    status: BookingStatus.CONFIRMED,
    check_in: '2099-01-01',
    check_out: '2099-01-03',
    room_type_id: 'rt1',
    rooms: 1,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BookingsService,
        { provide: getRepositoryToken(Booking), useValue: { findOne: jest.fn().mockResolvedValue(booking) } },
        { provide: getRepositoryToken(Inventory), useValue: { createQueryBuilder: jest.fn() } },
        { provide: getRepositoryToken(RoomType), useValue: {} },
        { provide: getRepositoryToken(Hotel), useValue: {} },
        { provide: getRepositoryToken(User), useValue: {} },
        { provide: DataSource, useValue: {} },
        { provide: PlatformSettingsService, useValue: { getBookingConfig: jest.fn() } },
        { provide: AgentRatePlansService, useValue: {} },
        { provide: RoomTypeRatesService, useValue: {} },
        { provide: NotificationsService, useValue: {} },
      ],
    }).compile();
    service = module.get(BookingsService);
  });

  it('forbids a transporter from cancelling a hotel booking', async () => {
    await expect(
      service.cancelBooking('b1', 'transporter-1', 'transporter', { reason: 'nope' } as any),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
