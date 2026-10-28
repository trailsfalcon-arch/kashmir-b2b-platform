import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ReportsService } from '../src/reports/reports.service';
import { Booking } from '../src/bookings/entities/booking.entity';
import { Hotel } from '../src/hotels/entities/hotel.entity';
import { RoomType } from '../src/room-types/entities/room-type.entity';
import { Inventory } from '../src/inventory/entities/inventory.entity';
import { HotelsService } from '../src/hotels/hotels.service';

describe('ReportsService - Net Revenue Reconciliation', () => {
  let service: ReportsService;

  const mockBookingRepo = {
    find: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockRoomTypeRepo = {
    find: jest.fn(),
  };

  const mockInventoryRepo = {
    find: jest.fn(),
  };

  const mockHotelsService = {
    findByUserId: jest.fn().mockResolvedValue({ id: 'hotel-1' }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReportsService,
        { provide: getRepositoryToken(Booking), useValue: mockBookingRepo },
        { provide: getRepositoryToken(RoomType), useValue: mockRoomTypeRepo },
        { provide: getRepositoryToken(Inventory), useValue: mockInventoryRepo },
        { provide: HotelsService, useValue: mockHotelsService },
      ],
    }).compile();

    service = module.get<ReportsService>(ReportsService);
  });

  it('should compute hotel net payout when hotel_payout is populated', () => {
    const booking = {
      final_total: 25000,
      platform_fee: 2500,
      hotel_payout: 22500,
    } as any;

    const netRevenue = (service as any).getBookingHotelRevenue(booking);
    expect(netRevenue).toBe(22500);
  });

  it('should fallback to (final_total - platform_fee) when hotel_payout is null or zero', () => {
    const booking = {
      final_total: 30000,
      platform_fee: 3000,
      hotel_payout: null,
    } as any;

    const netRevenue = (service as any).getBookingHotelRevenue(booking);
    expect(netRevenue).toBe(27000);
  });

  it('should return final_total when platform_fee is 0 and hotel_payout is null', () => {
    const booking = {
      final_total: 15000,
      platform_fee: 0,
      hotel_payout: null,
    } as any;

    const netRevenue = (service as any).getBookingHotelRevenue(booking);
    expect(netRevenue).toBe(15000);
  });
});
