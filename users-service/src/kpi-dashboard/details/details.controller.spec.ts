import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { DetailsController } from './details.controller';
import { DetailsService } from './details.service';

describe('DetailsController', () => {
  let controller: DetailsController;
  let service: DetailsService;

  const mockDetailsService = {
    getRevenueByStaff: jest.fn(),
    getStaffPerformance: jest.fn(),
    getLocationPerformance: jest.fn(),
    getTopTrendingServices: jest.fn(),
    getAllDetailsWithCustomComparison: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DetailsController],
      providers: [
        {
          provide: DetailsService,
          useValue: mockDetailsService,
        },
      ],
    }).compile();

    controller = module.get<DetailsController>(DetailsController);
    service = module.get<DetailsService>(DetailsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getDetails', () => {
    const tenantId = '7';
    const from = '2025-06-01';
    const to = '2025-06-30';

    it('should return all details successfully', async () => {
      const mockRevenueByStaff = {
        tenantId,
        from,
        to,
        data: [{ staffId: 'emp1', totalRevenue: 1000 }],
        page: 1,
        limit: 5,
        total: 1,
        totalPages: 1,
      };

      const mockStaffPerformance = {
        tenantId,
        from,
        to,
        data: [{ staffId: 'emp1', bookingValue: 1000 }],
        page: 1,
        limit: 5,
        total: 1,
        totalPages: 1,
      };

      const mockLocationPerformance = {
        tenantId,
        from,
        to,
        data: [{ locationId: 'loc1', totalBookingValue: 1000 }],
        page: 1,
        limit: 5,
        total: 1,
        totalPages: 1,
      };

      const mockTopTrendingServices = {
        tenantId,
        from,
        to,
        data: [{ serviceId: 'service1', percentChange: 50 }],
        page: 1,
        limit: 5,
        total: 1,
        totalPages: 1,
      };

      mockDetailsService.getRevenueByStaff.mockResolvedValue(mockRevenueByStaff);
      mockDetailsService.getStaffPerformance.mockResolvedValue(mockStaffPerformance);
      mockDetailsService.getLocationPerformance.mockResolvedValue(mockLocationPerformance);
      mockDetailsService.getTopTrendingServices.mockResolvedValue(mockTopTrendingServices);

      const result = await controller.getDetails(tenantId, from, to, '', '', 5, 1);

      expect(result).toEqual({
        revenueByStaff: mockRevenueByStaff,
        staffPerformance: mockStaffPerformance,
        locationPerformance: mockLocationPerformance,
        topTrendingServices: mockTopTrendingServices,
      });

      expect(service.getRevenueByStaff).toHaveBeenCalledWith(tenantId, from, to, 5, 1);
      expect(service.getStaffPerformance).toHaveBeenCalledWith(tenantId, from, to, 5, 1);
      expect(service.getLocationPerformance).toHaveBeenCalledWith(tenantId, from, to, 5, 1);
      expect(service.getTopTrendingServices).toHaveBeenCalledWith(tenantId, from, to, 5, 1);
    });

    it('should throw BadRequestException when tenantId is missing', async () => {
      await expect(controller.getDetails('', from, to, '', '', 5, 1)).rejects.toThrow(
        new BadRequestException('Missing X-Tenant-Id header'),
      );
    });

    it('should throw BadRequestException when from date is missing', async () => {
      await expect(controller.getDetails(tenantId, '', to, '', '', 5, 1)).rejects.toThrow(
        new BadRequestException('Query params "from" and "to" are required'),
      );
    });

    it('should throw BadRequestException when to date is missing', async () => {
      await expect(controller.getDetails(tenantId, from, '', '', '', 5, 1)).rejects.toThrow(
        new BadRequestException('Query params "from" and "to" are required'),
      );
    });

    it('should throw BadRequestException when from date is invalid', async () => {
      await expect(controller.getDetails(tenantId, 'invalid-date', to, '', '', 5, 1)).rejects.toThrow(
        new BadRequestException('Invalid "from" or "to" datetime format (use ISO 8601)'),
      );
    });

    it('should throw BadRequestException when to date is invalid', async () => {
      await expect(controller.getDetails(tenantId, from, 'invalid-date', '', '', 5, 1)).rejects.toThrow(
        new BadRequestException('Invalid "from" or "to" datetime format (use ISO 8601)'),
      );
    });

    it('should handle invalid limit parameter', async () => {
      const mockRevenueByStaff = {
        tenantId,
        from,
        to,
        data: [],
        page: 1,
        limit: 5,
        total: 0,
        totalPages: 1,
      };

      mockDetailsService.getRevenueByStaff.mockResolvedValue(mockRevenueByStaff);
      mockDetailsService.getStaffPerformance.mockResolvedValue(mockRevenueByStaff);
      mockDetailsService.getLocationPerformance.mockResolvedValue(mockRevenueByStaff);
      mockDetailsService.getTopTrendingServices.mockResolvedValue(mockRevenueByStaff);

      const result = await controller.getDetails(tenantId, from, to, '', '', -1, 1);

      expect(service.getRevenueByStaff).toHaveBeenCalledWith(tenantId, from, to, 5, 1);
    });

    it('should handle invalid page parameter', async () => {
      const mockRevenueByStaff = {
        tenantId,
        from,
        to,
        data: [],
        page: 1,
        limit: 5,
        total: 0,
        totalPages: 1,
      };

      mockDetailsService.getRevenueByStaff.mockResolvedValue(mockRevenueByStaff);
      mockDetailsService.getStaffPerformance.mockResolvedValue(mockRevenueByStaff);
      mockDetailsService.getLocationPerformance.mockResolvedValue(mockRevenueByStaff);
      mockDetailsService.getTopTrendingServices.mockResolvedValue(mockRevenueByStaff);

      const result = await controller.getDetails(tenantId, from, to, '', '', 5, -1);

      expect(service.getRevenueByStaff).toHaveBeenCalledWith(tenantId, from, to, 5, 1);
    });

    it('should handle non-finite limit parameter', async () => {
      const mockRevenueByStaff = {
        tenantId,
        from,
        to,
        data: [],
        page: 1,
        limit: 5,
        total: 0,
        totalPages: 1,
      };

      mockDetailsService.getRevenueByStaff.mockResolvedValue(mockRevenueByStaff);
      mockDetailsService.getStaffPerformance.mockResolvedValue(mockRevenueByStaff);
      mockDetailsService.getLocationPerformance.mockResolvedValue(mockRevenueByStaff);
      mockDetailsService.getTopTrendingServices.mockResolvedValue(mockRevenueByStaff);

      const result = await controller.getDetails(tenantId, from, to, '', '', Infinity, 1);

      expect(service.getRevenueByStaff).toHaveBeenCalledWith(tenantId, from, to, 5, 1);
    });

    it('should handle non-finite page parameter', async () => {
      const mockRevenueByStaff = {
        tenantId,
        from,
        to,
        data: [],
        page: 1,
        limit: 5,
        total: 0,
        totalPages: 1,
      };

      mockDetailsService.getRevenueByStaff.mockResolvedValue(mockRevenueByStaff);
      mockDetailsService.getStaffPerformance.mockResolvedValue(mockRevenueByStaff);
      mockDetailsService.getLocationPerformance.mockResolvedValue(mockRevenueByStaff);
      mockDetailsService.getTopTrendingServices.mockResolvedValue(mockRevenueByStaff);

      const result = await controller.getDetails(tenantId, from, to, '', '', 5, NaN);

      expect(service.getRevenueByStaff).toHaveBeenCalledWith(tenantId, from, to, 5, 1);
    });
  });

  describe('getDetailsComparison', () => {
    const tenantId = '7';
    const from = '2025-06-01';
    const to = '2025-06-30';

    it('should return comparison data successfully', async () => {
      const mockComparisonResult = {
        revenueByStaff: {
          current: { data: [{ totalRevenue: 1000 }] },
          previous: { data: [{ totalRevenue: 800 }] },
          change: 200,
          percentageChange: 25,
        },
        staffPerformance: {
          current: { data: [{ bookingValue: 1000 }] },
          previous: { data: [{ bookingValue: 800 }] },
          change: 200,
          percentageChange: 25,
        },
        locationPerformance: {
          current: { data: [{ totalBookingValue: 1000 }] },
          previous: { data: [{ totalBookingValue: 800 }] },
          change: 200,
          percentageChange: 25,
        },
        topTrendingServices: {
          current: { data: [{ currentCount: 10 }] },
          previous: { data: [{ currentCount: 8 }] },
          change: 2,
          percentageChange: 25,
        },
        from,
        to,
        limit: 5,
        page: 1,
      };

      mockDetailsService.getAllDetailsWithCustomComparison.mockResolvedValue(mockComparisonResult);

      const result = await controller.getDetailsComparison(tenantId, from, to, '', 5, 1);

      expect(result).toEqual(mockComparisonResult);
      expect(service.getAllDetailsWithCustomComparison).toHaveBeenCalledWith(tenantId, { from, to }, 5, 1);
    });

    it('should throw BadRequestException when tenantId is missing', async () => {
      await expect(controller.getDetailsComparison('', from, to, '', 5, 1)).rejects.toThrow(
        new BadRequestException('Missing X-Tenant-Id header'),
      );
    });

    it('should throw BadRequestException when from date is missing', async () => {
      await expect(controller.getDetailsComparison(tenantId, '', to, '', 5, 1)).rejects.toThrow(
        new BadRequestException('Query params "from" and "to" are required'),
      );
    });

    it('should throw BadRequestException when to date is missing', async () => {
      await expect(controller.getDetailsComparison(tenantId, from, '', '', 5, 1)).rejects.toThrow(
        new BadRequestException('Query params "from" and "to" are required'),
      );
    });

    it('should throw BadRequestException when from date is invalid', async () => {
      await expect(controller.getDetailsComparison(tenantId, 'invalid-date', to, '', 5, 1)).rejects.toThrow(
        new BadRequestException('Invalid "from" or "to" datetime format (use ISO 8601)'),
      );
    });

    it('should throw BadRequestException when to date is invalid', async () => {
      await expect(controller.getDetailsComparison(tenantId, from, 'invalid-date', '', 5, 1)).rejects.toThrow(
        new BadRequestException('Invalid "from" or "to" datetime format (use ISO 8601)'),
      );
    });

    it('should handle invalid limit parameter', async () => {
      const mockComparisonResult = {
        revenueByStaff: { current: { data: [] }, previous: { data: [] }, change: 0, percentageChange: 0 },
        staffPerformance: { current: { data: [] }, previous: { data: [] }, change: 0, percentageChange: 0 },
        locationPerformance: { current: { data: [] }, previous: { data: [] }, change: 0, percentageChange: 0 },
        topTrendingServices: { current: { data: [] }, previous: { data: [] }, change: 0, percentageChange: 0 },
        from,
        to,
        limit: 5,
        page: 1,
      };

      mockDetailsService.getAllDetailsWithCustomComparison.mockResolvedValue(mockComparisonResult);

      const result = await controller.getDetailsComparison(tenantId, from, to, '', -1, 1);

      expect(service.getAllDetailsWithCustomComparison).toHaveBeenCalledWith(tenantId, { from, to }, 5, 1);
    });

    it('should handle invalid page parameter', async () => {
      const mockComparisonResult = {
        revenueByStaff: { current: { data: [] }, previous: { data: [] }, change: 0, percentageChange: 0 },
        staffPerformance: { current: { data: [] }, previous: { data: [] }, change: 0, percentageChange: 0 },
        locationPerformance: { current: { data: [] }, previous: { data: [] }, change: 0, percentageChange: 0 },
        topTrendingServices: { current: { data: [] }, previous: { data: [] }, change: 0, percentageChange: 0 },
        from,
        to,
        limit: 5,
        page: 1,
      };

      mockDetailsService.getAllDetailsWithCustomComparison.mockResolvedValue(mockComparisonResult);

      const result = await controller.getDetailsComparison(tenantId, from, to, '', 5, -1);

      expect(service.getAllDetailsWithCustomComparison).toHaveBeenCalledWith(tenantId, { from, to }, 5, 1);
    });
  });
});
