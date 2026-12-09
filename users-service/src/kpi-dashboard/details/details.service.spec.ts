import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DetailsService } from './details.service';
import { KpisdbBookingEntity } from '../enities/kpisdb_booking';
import { KpisdbDepositEntity } from '../enities/kpisdb_deposit';
import { KpisdbBookingStatusEntity } from '../enities/kpisdb_booking_status';
import { ServiceBooking } from '../enities/service-booking.entity';
import { Booking } from '../enities/booking.entity';
import { EmployeeProfile } from '../../sales-management/entities/employee-profile.entity';

describe('DetailsService', () => {
  let service: DetailsService;
  let bookingSummaryRepo: Repository<KpisdbBookingEntity>;
  let depositSummaryRepo: Repository<KpisdbDepositEntity>;
  let bookingstatusRepo: Repository<KpisdbBookingStatusEntity>;
  let serviceBookingRepo: Repository<ServiceBooking>;
  let bookingRepo: Repository<Booking>;
  let employeeRepo: Repository<EmployeeProfile>;

  const mockBookingSummaryRepo = {
    find: jest.fn(),
  };

  const mockDepositSummaryRepo = {
    find: jest.fn(),
  };

  const mockBookingstatusRepo = {
    find: jest.fn(),
  };

  const mockServiceBookingRepo = {
    find: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockBookingRepo = {
    find: jest.fn(),
  };

  const mockEmployeeRepo = {
    find: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DetailsService,
        {
          provide: getRepositoryToken(KpisdbBookingEntity, 'komo_booking_product'),
          useValue: mockBookingSummaryRepo,
        },
        {
          provide: getRepositoryToken(KpisdbDepositEntity, 'komo_booking_product'),
          useValue: mockDepositSummaryRepo,
        },
        {
          provide: getRepositoryToken(KpisdbBookingStatusEntity, 'komo_booking_product'),
          useValue: mockBookingstatusRepo,
        },
        {
          provide: getRepositoryToken(ServiceBooking, 'komo_booking_product'),
          useValue: mockServiceBookingRepo,
        },
        {
          provide: getRepositoryToken(Booking, 'komo_booking_product'),
          useValue: mockBookingRepo,
        },
        {
          provide: getRepositoryToken(EmployeeProfile),
          useValue: mockEmployeeRepo,
        },
      ],
    }).compile();

    service = module.get<DetailsService>(DetailsService);
    bookingSummaryRepo = module.get<Repository<KpisdbBookingEntity>>(
      getRepositoryToken(KpisdbBookingEntity, 'komo_booking_product'),
    );
    depositSummaryRepo = module.get<Repository<KpisdbDepositEntity>>(
      getRepositoryToken(KpisdbDepositEntity, 'komo_booking_product'),
    );
    bookingstatusRepo = module.get<Repository<KpisdbBookingStatusEntity>>(
      getRepositoryToken(KpisdbBookingStatusEntity, 'komo_booking_product'),
    );
    serviceBookingRepo = module.get<Repository<ServiceBooking>>(
      getRepositoryToken(ServiceBooking, 'komo_booking_product'),
    );
    bookingRepo = module.get<Repository<Booking>>(
      getRepositoryToken(Booking, 'komo_booking_product'),
    );
    employeeRepo = module.get<Repository<EmployeeProfile>>(
      getRepositoryToken(EmployeeProfile),
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getRevenueByStaff', () => {
    const tenantId = '7';
    const from = '2025-06-01';
    const to = '2025-06-30';

    it('should return empty data when no services or bookings found', async () => {
      mockServiceBookingRepo.find.mockResolvedValue([]);
      mockBookingRepo.find.mockResolvedValue([]);

      const result = await service.getRevenueByStaff(tenantId, from, to);

      expect(result).toEqual({
        tenantId,
        from,
        to,
        data: [],
      });
    });

    it('should calculate revenue by staff correctly', async () => {
      const mockServices = [
        {
          id: '1',
          createdByEmployeeId: 'emp1',
          price: 100,
          status: 'Done',
          createdAt: new Date('2025-06-15'),
        },
        {
          id: '2',
          createdByEmployeeId: 'emp1',
          price: 200,
          status: 'Done',
          createdAt: new Date('2025-06-16'),
        },
        {
          id: '3',
          createdByEmployeeId: 'emp2',
          price: 150,
          status: 'Refund',
          createdAt: new Date('2025-06-17'),
        },
      ];

      const mockBookings = [
        {
          id: '1',
          createdByEmployeeId: 'emp1',
          depositAmount: 50,
          createdAt: new Date('2025-06-15'),
        },
        {
          id: '2',
          createdByEmployeeId: 'emp2',
          depositAmount: 75,
          createdAt: new Date('2025-06-16'),
        },
      ];

      const mockEmployees = [
        { id: 'emp1', firstName: 'John', lastName: 'Doe' },
        { id: 'emp2', firstName: 'Jane', lastName: 'Smith' },
      ];

      mockServiceBookingRepo.find.mockResolvedValue(mockServices);
      mockBookingRepo.find.mockResolvedValue(mockBookings);
      mockEmployeeRepo.find.mockResolvedValue(mockEmployees);

      const result = await service.getRevenueByStaff(tenantId, from, to);

      expect(result.tenantId).toBe(tenantId);
      expect(result.from).toBe(from);
      expect(result.to).toBe(to);
      expect(result.data).toHaveLength(2);
      expect(result.data[0]).toEqual({
        staffId: 'emp1',
        staffName: 'John Doe',
        totalRevenue: 300, // 100 + 200
        deposit: 50,
      });
      expect(result.data[1]).toEqual({
        staffId: 'emp2',
        staffName: 'Jane Smith',
        totalRevenue: -150, // 150 refund
        deposit: 75,
      });
    });

    it('should handle pagination correctly', async () => {
      const mockServices = Array.from({ length: 10 }, (_, i) => ({
        id: `${i + 1}`,
        createdByEmployeeId: `emp${i + 1}`,
        price: 100,
        status: 'Done',
        createdAt: new Date('2025-06-15'),
      }));

      const mockEmployees = Array.from({ length: 10 }, (_, i) => ({
        id: `emp${i + 1}`,
        firstName: `Employee${i + 1}`,
        lastName: 'Test',
      }));

      mockServiceBookingRepo.find.mockResolvedValue(mockServices);
      mockBookingRepo.find.mockResolvedValue([]);
      mockEmployeeRepo.find.mockResolvedValue(mockEmployees);

      const result = await service.getRevenueByStaff(tenantId, from, to, 3, 2);

      expect(result.page).toBe(2);
      expect(result.limit).toBe(3);
      expect(result.total).toBe(10);
      expect(result.totalPages).toBe(4);
      expect(result.data).toHaveLength(3);
    });
  });

  describe('getStaffPerformance', () => {
    const tenantId = '7';
    const from = '2025-06-01';
    const to = '2025-06-30';

    it('should return empty data when no services found', async () => {
      mockServiceBookingRepo.find.mockResolvedValue([]);

      const result = await service.getStaffPerformance(tenantId, from, to);

      expect(result).toEqual({
        tenantId,
        from,
        to,
        data: [],
      });
    });

    it('should calculate staff performance correctly', async () => {
      const mockServices = [
        {
          id: '1',
          createdByEmployeeId: 'emp1',
          price: 100,
          status: 'Done',
          createdAt: new Date('2025-06-15'),
        },
        {
          id: '2',
          createdByEmployeeId: 'emp1',
          price: 200,
          status: 'Done',
          createdAt: new Date('2025-06-16'),
        },
        {
          id: '3',
          createdByEmployeeId: 'emp1',
          price: 150,
          status: 'Refund',
          createdAt: new Date('2025-06-17'),
        },
      ];

      const mockEmployees = [
        { id: 'emp1', firstName: 'John', lastName: 'Doe' },
      ];

      mockServiceBookingRepo.find.mockResolvedValue(mockServices);
      mockEmployeeRepo.find.mockResolvedValue(mockEmployees);

      const result = await service.getStaffPerformance(tenantId, from, to);

      expect(result.data).toHaveLength(1);
      expect(result.data[0]).toEqual({
        staffId: 'emp1',
        staffName: 'John Doe',
        bookingValue: 450, // 100 + 200 + 150
        bookings: 3,
        refund: 150,
        aov: 150, // 450 / 3
      });
    });
  });

  describe('getLocationPerformance', () => {
    const tenantId = '7';
    const from = '2025-06-01';
    const to = '2025-06-30';

    it('should calculate location performance correctly', async () => {
      const mockQueryBuilder = {
        innerJoin: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue([
          {
            locationId: 'loc1',
            bookingValue: '500',
            bookings: '3',
          },
          {
            locationId: 'loc2',
            bookingValue: '300',
            bookings: '2',
          },
        ]),
      };

      mockServiceBookingRepo.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      const result = await service.getLocationPerformance(tenantId, from, to);

      expect(result.data).toHaveLength(2);
      expect(result.data[0]).toEqual({
        locationId: 'loc1',
        totalBookingValue: 500,
        bookings: 3,
        aov: 166.67,
      });
      expect(result.data[1]).toEqual({
        locationId: 'loc2',
        totalBookingValue: 300,
        bookings: 2,
        aov: 150,
      });
    });
  });

  describe('getTopTrendingServices', () => {
    const tenantId = '7';
    const from = '2025-06-01';
    const to = '2025-06-30';

    it('should calculate trending services correctly', async () => {
      const mockQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        getRawMany: jest.fn()
          .mockResolvedValueOnce([
            { serviceId: 'service1', count: '5' },
            { serviceId: 'service2', count: '3' },
          ])
          .mockResolvedValueOnce([
            { serviceId: 'service1', count: '2' },
            { serviceId: 'service2', count: '3' },
          ]),
      };

      mockServiceBookingRepo.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      const result = await service.getTopTrendingServices(tenantId, from, to);

      expect(result.data).toHaveLength(2);
      expect(result.data[0]).toEqual({
        serviceId: 'service1',
        percentChange: 150, // (5-2)/2 * 100
        currentCount: 5,
        previousCount: 2,
      });
      expect(result.data[1]).toEqual({
        serviceId: 'service2',
        percentChange: 0, // (3-3)/3 * 100
        currentCount: 3,
        previousCount: 3,
      });
    });
  });

  describe('getAllDetailsWithCustomComparison', () => {
    const tenantId = '7';
    const from = '2025-06-01';
    const to = '2025-06-30';

    it('should return all details with comparison', async () => {
      const mockComparisonResult = {
        current: { data: [{ totalRevenue: 1000 }] },
        previous: { data: [{ totalRevenue: 800 }] },
        comparison: {
          change: 200,
          percentageChange: 25,
          trend: 'up' as const,
        },
        comparisonType: 'custom' as const,
      };

      jest.spyOn(service, 'getRevenueByStaffWithCustomComparison').mockResolvedValue(mockComparisonResult);
      jest.spyOn(service, 'getStaffPerformanceWithCustomComparison').mockResolvedValue(mockComparisonResult);
      jest.spyOn(service, 'getLocationPerformanceWithCustomComparison').mockResolvedValue(mockComparisonResult);
      jest.spyOn(service, 'getTopTrendingServicesWithCustomComparison').mockResolvedValue(mockComparisonResult);

      const result = await service.getAllDetailsWithCustomComparison(tenantId, { from, to });

      expect(result).toEqual({
        revenueByStaff: mockComparisonResult,
        staffPerformance: mockComparisonResult,
        locationPerformance: mockComparisonResult,
        topTrendingServices: mockComparisonResult,
        from,
        to,
        limit: 5,
        page: 1,
      });
    });
  });
});
