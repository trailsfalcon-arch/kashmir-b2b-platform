import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { BookingsService } from '../src/bookings/bookings.service';
import { Booking } from '../src/bookings/entities/booking.entity';
import { Inventory } from '../src/inventory/entities/inventory.entity';
import { RoomType } from '../src/room-types/entities/room-type.entity';
import { Hotel } from '../src/hotels/entities/hotel.entity';
import { User } from '../src/users/entities/user.entity';
import { BookingStatus, OccupancyType } from '../src/common/enums';
import { PlatformSettingsService } from '../src/platform-settings/platform-settings.service';
import { AgentRatePlansService } from '../src/agent-rate-plans/agent-rate-plans.service';
import { RoomTypeRatesService } from '../src/room-type-rates/room-type-rates.service';
import { NotificationsService } from '../src/notifications/notifications.service';

describe('BookingsService - Lifecycle, Pricing & State Transitions', () => {
  let service: BookingsService;

  const mockBookingRepo = {
    count: jest.fn(),
    findOne: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockInventoryRepo = {
    find: jest.fn(),
    findOne: jest.fn(),
    save: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockRoomTypeRepo = {
    findOne: jest.fn(),
  };

  const mockHotelRepo = {
    findOne: jest.fn(),
  };

  const mockUserRepo = {
    findOne: jest.fn(),
  };

  const mockDataSource = {
    transaction: jest.fn(),
  };

  const mockSettingsService = {
    get: jest.fn().mockImplementation((key: string) => {
      if (key === 'platform_fee_percent') return '5';
      if (key === 'booking_prefix') return 'KBB';
      return null;
    }),
    getBookingConfig: jest.fn().mockResolvedValue({
      max_hold_per_agent: 5,
      hold_duration_minutes: 15,
      auto_expire_hours: 24,
    }),
    isEscrowEnabled: jest.fn().mockResolvedValue(false),
  };

  const mockRatePlanService = {
    getAgentRate: jest.fn(),
    applyPlanToNightlyRates: jest.fn(),
  };

  const mockRateCardService = {
    getRate: jest.fn(),
  };

  const mockNotifService = {
    notifyBookingConfirmed: jest.fn(),
    notifyBookingCancelled: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BookingsService,
        { provide: getRepositoryToken(Booking), useValue: mockBookingRepo },
        { provide: getRepositoryToken(Inventory), useValue: mockInventoryRepo },
        { provide: getRepositoryToken(RoomType), useValue: mockRoomTypeRepo },
        { provide: getRepositoryToken(Hotel), useValue: mockHotelRepo },
        { provide: getRepositoryToken(User), useValue: mockUserRepo },
        { provide: DataSource, useValue: mockDataSource },
        { provide: PlatformSettingsService, useValue: mockSettingsService },
        { provide: AgentRatePlansService, useValue: mockRatePlanService },
        { provide: RoomTypeRatesService, useValue: mockRateCardService },
        { provide: NotificationsService, useValue: mockNotifService },
      ],
    }).compile();

    service = module.get<BookingsService>(BookingsService);
  });

  describe('Occupancy calculation', () => {
    it('should return correct adult counts per room occupancy', () => {
      expect((service as any).getAdultsForOccupancy(OccupancyType.SINGLE)).toBe(1);
      expect((service as any).getAdultsForOccupancy(OccupancyType.DOUBLE)).toBe(2);
      expect((service as any).getAdultsForOccupancy(OccupancyType.TRIPLE)).toBe(3);
      expect((service as any).getAdultsForOccupancy(OccupancyType.QUAD)).toBe(4);
    });
  });

  describe('Hotel Confirmation & Spot Discount Application', () => {
    it('should apply adjusted nightly rate discount and recalculate platform fee and hotel payout', async () => {
      const mockBooking = {
        id: 'b-1',
        booking_ref: 'KBB-2026-00001',
        status: BookingStatus.PENDING,
        standard_total: 20000,
        agent_rate_total: 18000,
        rooms: 1,
        nights: 3,
        extra_charges_total: 0,
        final_total: 18000,
        platform_fee: 900,
        hotel_payout: 17100,
        hotel: { user_id: 'hotel-user-1', hotel_name: 'Grand Palace' },
        price_breakdown: [
          { date: '2026-09-01', extra_charges: 0 },
          { date: '2026-09-02', extra_charges: 0 },
          { date: '2026-09-03', extra_charges: 0 },
        ],
      };

      mockBookingRepo.findOne.mockResolvedValue(mockBooking);
      mockBookingRepo.save.mockImplementation((b) => Promise.resolve(b));

      const updated = await service.confirmByHotel('b-1', 'hotel-user-1', {
        adjusted_rate_per_night: 5000, // 5000 * 3 = 15000 (discounted from 18000)
        discount_reason: 'Off-season promotional discount',
        hotel_notes: 'Confirmed Deluxe Room',
      });

      expect(updated.status).toBe(BookingStatus.CONFIRMED);
      expect(updated.has_spot_discount).toBe(true);
      expect(updated.final_total).toBe(15000);
      expect(updated.platform_fee).toBe(750); // 5% of 15000
      expect(updated.hotel_payout).toBe(14250); // 15000 - 750
      expect(updated.spot_discount_reason).toBe('Off-season promotional discount');
    });

    it('should confirm booking at standard agent rate when no spot discount is passed', async () => {
      const mockBooking = {
        id: 'b-2',
        booking_ref: 'KBB-2026-00002',
        status: BookingStatus.PENDING,
        standard_total: 20000,
        agent_rate_total: 18000,
        rooms: 1,
        nights: 2,
        extra_charges_total: 0,
        final_total: 18000,
        platform_fee: 900,
        hotel_payout: 17100,
        hotel: { user_id: 'hotel-user-1', hotel_name: 'Grand Palace' },
      };

      mockBookingRepo.findOne.mockResolvedValue(mockBooking);
      mockBookingRepo.save.mockImplementation((b) => Promise.resolve(b));

      const updated = await service.confirmByHotel('b-2', 'hotel-user-1', {});

      expect(updated.status).toBe(BookingStatus.CONFIRMED);
      expect(updated.final_total).toBe(18000);
      expect(updated.platform_fee).toBe(900);
      expect(updated.hotel_payout).toBe(17100);
    });
  });
});
