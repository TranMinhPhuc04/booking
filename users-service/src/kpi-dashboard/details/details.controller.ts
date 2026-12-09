import {
  Controller,
  Get,
  Headers,
  Query,
  DefaultValuePipe,
  ParseIntPipe,
  BadRequestException,
  Res,
} from "@nestjs/common";
import { Response } from "express";
import { DetailsService } from "./details.service";

@Controller("api/dashboard/details")
export class DetailsController {
  constructor(private readonly svc: DetailsService) {}

  @Get()
  async getDetails(
    @Headers("X-Tenant-Id") tenantId: string,
    @Query("from") from: string,
    @Query("to") to: string,
    @Query("saleId") saleId: string,
    @Query("keyword") keyword: string,
    // Pagination cho từng card riêng biệt
    @Query("revenue_limit", new DefaultValuePipe(10), ParseIntPipe) revenueLimit: number,
    @Query("revenue_page", new DefaultValuePipe(1), ParseIntPipe) revenuePage: number,
    @Query("staff_limit", new DefaultValuePipe(10), ParseIntPipe) staffLimit: number,
    @Query("staff_page", new DefaultValuePipe(1), ParseIntPipe) staffPage: number,
    @Query("location_limit", new DefaultValuePipe(10), ParseIntPipe) locationLimit: number,
    @Query("location_page", new DefaultValuePipe(1), ParseIntPipe) locationPage: number,
    @Query("services_limit", new DefaultValuePipe(10), ParseIntPipe) servicesLimit: number,
    @Query("services_page", new DefaultValuePipe(1), ParseIntPipe) servicesPage: number,
  ) {
    if (!tenantId) throw new BadRequestException("Missing X-Tenant-Id header");
    if (!from || !to)
      throw new BadRequestException(
        'Query params "from" and "to" are required',
      );

    const fromDate = new Date(from);
    const toDate = new Date(to);
    if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
      throw new BadRequestException(
        'Invalid "from" or "to" datetime format (use ISO 8601)',
      );
    }

    // NFR01: Validate per_page values (10, 25, 50) cho từng card
    const validLimits = [10, 25, 50];
    const validateLimit = (limit: number) => validLimits.includes(limit) && limit > 0 && Number.isFinite(limit) ? limit : 10;
    const validatePage = (page: number) => page > 0 && Number.isFinite(page) ? page : 1;

    const [
      revenueByStaff,
      staffPerformance,
      locationPerformance,
      topTrendingServices,
    ] = await Promise.all([
      this.svc.getRevenueByStaff(tenantId, from, to, validateLimit(revenueLimit), validatePage(revenuePage), saleId),
      this.svc.getStaffPerformance(tenantId, from, to, validateLimit(staffLimit), validatePage(staffPage), saleId),
      this.svc.getLocationPerformance(tenantId, from, to, validateLimit(locationLimit), validatePage(locationPage)),
      this.svc.getTopTrendingServices(tenantId, from, to, validateLimit(servicesLimit), validatePage(servicesPage), saleId),
    ]);

    const data: any = {};
    if (
      !keyword ||
      keyword === "revenueByStaff"
    ) {
      data.revenueByStaff = revenueByStaff;
    }
    if (
      !keyword ||
      keyword === "staffPerformance"
    ) {
      data.staffPerformance = staffPerformance;
    }
    if (
      !keyword ||
      keyword === "locationPerformance"
    ) {
      data.locationPerformance = locationPerformance;
    }
    if (
      !keyword ||
      keyword === "topTrendingServices"
    ) {
      data.topTrendingServices = topTrendingServices;
    }

    return {
      saleId,
      keyword,
      data,
      pagination: {
        revenueByStaff: {
          current_page: revenuePage,
          per_page: revenueLimit,
          total: revenueByStaff.total || 0,
          total_pages: revenueByStaff.totalPages || 0
        },
        staffPerformance: {
          current_page: staffPage,
          per_page: staffLimit,
          total: staffPerformance.total || 0,
          total_pages: staffPerformance.totalPages || 0
        },
        locationPerformance: {
          current_page: locationPage,
          per_page: locationLimit,
          total: locationPerformance.total || 0,
          total_pages: locationPerformance.totalPages || 0
        },
        topTrendingServices: {
          current_page: servicesPage,
          per_page: servicesLimit,
          total: topTrendingServices.total || 0,
          total_pages: topTrendingServices.totalPages || 0
        }
      }
    };
  }

  @Get("revenue-by-staff")
  async getRevenueByStaff(
    @Headers("X-Tenant-Id") tenantId: string,
    @Query("from") from: string,
    @Query("to") to: string,
    @Query("saleId") saleId: string,
    @Query("limit", new DefaultValuePipe(10), ParseIntPipe) limit: number,
    @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
  ) {
    if (!tenantId) throw new BadRequestException("Missing X-Tenant-Id header");
    if (!from || !to)
      throw new BadRequestException(
        'Query params "from" and "to" are required',
      );

    const fromDate = new Date(from);
    const toDate = new Date(to);
    if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
      throw new BadRequestException(
        'Invalid "from" or "to" datetime format (use ISO 8601)',
      );
    }

    const validLimits = [10, 25, 50];
    const validatedLimit = validLimits.includes(limit) && limit > 0 && Number.isFinite(limit) ? limit : 10;
    const validatedPage = page > 0 && Number.isFinite(page) ? page : 1;

    return this.svc.getRevenueByStaff(tenantId, from, to, validatedLimit, validatedPage, saleId);
  }

  @Get("staff-performance")
  async getStaffPerformance(
    @Headers("X-Tenant-Id") tenantId: string,
    @Query("from") from: string,
    @Query("to") to: string,
    @Query("saleId") saleId: string,
    @Query("limit", new DefaultValuePipe(10), ParseIntPipe) limit: number,
    @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
  ) {
    if (!tenantId) throw new BadRequestException("Missing X-Tenant-Id header");
    if (!from || !to)
      throw new BadRequestException(
        'Query params "from" and "to" are required',
      );

    const fromDate = new Date(from);
    const toDate = new Date(to);
    if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
      throw new BadRequestException(
        'Invalid "from" or "to" datetime format (use ISO 8601)',
      );
    }

    const validLimits = [10, 25, 50];
    const validatedLimit = validLimits.includes(limit) && limit > 0 && Number.isFinite(limit) ? limit : 10;
    const validatedPage = page > 0 && Number.isFinite(page) ? page : 1;

    return this.svc.getStaffPerformance(tenantId, from, to, validatedLimit, validatedPage, saleId);
  }

  @Get("location-performance")
  async getLocationPerformance(
    @Headers("X-Tenant-Id") tenantId: string,
    @Query("from") from: string,
    @Query("to") to: string,
    @Query("limit", new DefaultValuePipe(10), ParseIntPipe) limit: number,
    @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
  ) {
    if (!tenantId) throw new BadRequestException("Missing X-Tenant-Id header");
    if (!from || !to)
      throw new BadRequestException(
        'Query params "from" and "to" are required',
      );

    const fromDate = new Date(from);
    const toDate = new Date(to);
    if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
      throw new BadRequestException(
        'Invalid "from" or "to" datetime format (use ISO 8601)',
      );
    }

    const validLimits = [10, 25, 50];
    const validatedLimit = validLimits.includes(limit) && limit > 0 && Number.isFinite(limit) ? limit : 10;
    const validatedPage = page > 0 && Number.isFinite(page) ? page : 1;

    return this.svc.getLocationPerformance(tenantId, from, to, validatedLimit, validatedPage);
  }

  @Get("top-trending-services")
  async getTopTrendingServices(
    @Headers("X-Tenant-Id") tenantId: string,
    @Query("from") from: string,
    @Query("to") to: string,
    @Query("saleId") saleId: string,
    @Query("limit", new DefaultValuePipe(10), ParseIntPipe) limit: number,
    @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
  ) {
    if (!tenantId) throw new BadRequestException("Missing X-Tenant-Id header");
    if (!from || !to)
      throw new BadRequestException(
        'Query params "from" and "to" are required',
      );

    const fromDate = new Date(from);
    const toDate = new Date(to);
    if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
      throw new BadRequestException(
        'Invalid "from" or "to" datetime format (use ISO 8601)',
      );
    }

    const validLimits = [10, 25, 50];
    const validatedLimit = validLimits.includes(limit) && limit > 0 && Number.isFinite(limit) ? limit : 10;
    const validatedPage = page > 0 && Number.isFinite(page) ? page : 1;

    return this.svc.getTopTrendingServices(tenantId, from, to, validatedLimit, validatedPage, saleId);
  }

  @Get("compare")
  async getDetailsComparison(
    @Headers("X-Tenant-Id") tenantId: string,
    @Query("from") from: string,
    @Query("to") to: string,
    @Query("saleId") saleId: string,
    @Query("limit", new DefaultValuePipe(10), ParseIntPipe) limit: number,
    @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
  ) {
    if (!tenantId) throw new BadRequestException("Missing X-Tenant-Id header");
    if (!from || !to)
      throw new BadRequestException(
        'Query params "from" and "to" are required',
      );

    const fromDate = new Date(from);
    const toDate = new Date(to);
    if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
      throw new BadRequestException(
        'Invalid "from" or "to" datetime format (use ISO 8601)',
      );
    }

    // NFR01: Validate per_page values (10, 25, 50)
    const validLimits = [10, 25, 50];
    if (!validLimits.includes(limit) || limit <= 0 || !Number.isFinite(limit)) limit = 10;
    if (page <= 0 || !Number.isFinite(page)) page = 1;

    return this.svc.getAllDetailsWithCustomComparison(
      tenantId,
      { from, to, saleId },
      limit,
      page,
    );
  }

  @Get("export/excel")
  async exportDetailsToExcel(
    @Headers("X-Tenant-Id") tenantId: string,
    @Query("from") from: string,
    @Query("to") to: string,
    @Query("saleId") saleId: string,
    @Query("type") type: string, // revenueByStaff, staffPerformance, locationPerformance, topTrendingServices
    @Res() res: Response,
  ) {
    // Set timeout to 60 seconds
    res.setTimeout(60000);
    if (!tenantId) throw new BadRequestException("Missing X-Tenant-Id header");
    if (!from || !to)
      throw new BadRequestException(
        'Query params "from" and "to" are required',
      );
    if (!type)
      throw new BadRequestException('Query param "type" is required');

    const fromDate = new Date(from);
    const toDate = new Date(to);
    if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
      throw new BadRequestException(
        'Invalid "from" or "to" datetime format (use ISO 8601)',
      );
    }

    const excelBuffer = await this.svc.exportToExcel(
      tenantId,
      from,
      to,
      type,
      saleId,
    );

    const fileName = `details_${type}_${from}_to_${to}.xlsx`;
    
    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${fileName}"`,
      'Content-Length': excelBuffer.length.toString(),
    });

    res.send(excelBuffer);
  }
}
