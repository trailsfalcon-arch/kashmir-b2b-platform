import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AdminService } from '../src/admin/admin.service';
import { User } from '../src/users/entities/user.entity';
import { Hotel } from '../src/hotels/entities/hotel.entity';
import { Booking } from '../src/bookings/entities/booking.entity';
import { NotificationsService } from '../src/notifications/notifications.service';
import { HotelsService } from '../src/hotels/hotels.service';

describe('AdminService - Pagination & Scaling', () => {
  let service: AdminService;

  const mockQueryBuilder = {
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    getManyAndCount: jest.fn(),
  };

  const mockUserRepo = {
    createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
  };

  const mockHotelRepo = {
    createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
  };

  const mockBookingRepo = {};
  const mockNotifService = {};
  const mockHotelsService = {};

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminService,
        { provide: getRepositoryToken(User), useValue: mockUserRepo },
        { provide: getRepositoryToken(Hotel), useValue: mockHotelRepo },
        { provide: getRepositoryToken(Booking), useValue: mockBookingRepo },
        { provide: NotificationsService, useValue: mockNotifService },
        { provide: HotelsService, useValue: mockHotelsService },
      ],
    }).compile();

    service = module.get<AdminService>(AdminService);
  });

  it('should paginate agents with page and limit calculations', async () => {
    const fakeAgents = [
      { id: 'agent-1', name: 'Valley Travels', email: 'vt@example.com' },
      { id: 'agent-2', name: 'Snow Peak DMC', email: 'sp@example.com' },
    ];
    mockQueryBuilder.getManyAndCount.mockResolvedValue([fakeAgents, 45]);

    const result = await service.listAgents({ page: 2, limit: 10 });

    expect(mockQueryBuilder.skip).toHaveBeenCalledWith(10); // (2 - 1) * 10
    expect(mockQueryBuilder.take).toHaveBeenCalledWith(10);
    expect(result.count).toBe(45);
    expect(result.total).toBe(45);
    expect(result.page).toBe(2);
    expect(result.limit).toBe(10);
    expect(result.total_pages).toBe(5); // ceil(45 / 10)
    expect(result.agents.length).toBe(2);
  });

  it('should paginate hotels with page and limit calculations', async () => {
    const fakeHotels = [
      { id: 'hotel-1', hotel_name: 'Pahalgam Pines', city: 'Pahalgam' },
    ];
    mockQueryBuilder.getManyAndCount.mockResolvedValue([fakeHotels, 25]);

    const result = await service.listHotels({ page: 3, limit: 10 });

    expect(mockQueryBuilder.skip).toHaveBeenCalledWith(20); // (3 - 1) * 10
    expect(mockQueryBuilder.take).toHaveBeenCalledWith(10);
    expect(result.count).toBe(25);
    expect(result.total).toBe(25);
    expect(result.page).toBe(3);
    expect(result.limit).toBe(10);
    expect(result.total_pages).toBe(3); // ceil(25 / 10)
    expect(result.hotels.length).toBe(1);
  });
});
