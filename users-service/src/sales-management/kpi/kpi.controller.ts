// src/sales-management/kpi/kpi.controller.ts

import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Patch,
  Param,
  Query,
  Body,
  ParseIntPipe,
  DefaultValuePipe,
  BadRequestException,
  NotFoundException,
  InternalServerErrorException,
  Headers,
} from "@nestjs/common";
import { KpiService, KpiStatusUpdateResult } from "./kpi.service";
import { CreateKpiDto } from "../dto/kpi/create-kpi.dto";
import { UpdateKpiDto } from "../dto/kpi/update-kpi.dto";
import { ToggleStatusDto } from "../dto/kpi/toggle-status.dto";

@Controller("/api/kpis")
export class KpiController {
  constructor(private readonly svc: KpiService) {}

  /**
   * Get all KPI targets by tenantId
   */
  @Get()
  async findAll(
    @Headers("X-Tenant-Id") tenantId: string,
    @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query("per_page", new DefaultValuePipe(20), ParseIntPipe) perPage: number,

    // core query params
    @Query("saleId") saleId?: string,
    @Query("saleName") saleName?: string,
    @Query("keyword") keyword?: string,
    @Query("year") yearStr?: string,
    @Query("month") monthStr?: string,
    @Query("periodNumber") periodNumberStr?: string,
    @Query("reminderDays") reminderDaysStr?: string,
    @Query("target") targetStr?: string,
    @Query("setAsDefault") setAsDefaultStr?: string,
    @Query("timePeriod") timePeriod?: string,
    @Query("assignment") assignment?: string,

    // comma-separated multi params
    @Query("locationId") locationIdRaw?: string,
    @Query("active") activeRaw?: string,
    @Query("achievement") achievementRaw?: string
  ) {
    try {
      // ===== Helper functions =====
      const toNumber = (
        v?: string,
        name?: string,
        min?: number,
        max?: number
      ) => {
        if (v == null) return null;
        const num = parseInt(v, 10);
        if (isNaN(num)) throw new BadRequestException(`${name} phải là số`);
        if (min && num < min) throw new BadRequestException(`${name} < ${min}`);
        if (max && num > max) throw new BadRequestException(`${name} > ${max}`);
        return num;
      };

      const toArray = (v?: string): string[] | null => {
        if (!v) return null;
        return v
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
      };

      const toBooleanArray = (v?: string): boolean[] | boolean | null => {
        if (!v) return null;
        const arr = v.split(",").map((x) => {
          const trimmed = x.trim().toLowerCase();
          if (trimmed === "true") return true;
          if (trimmed === "false") return false;
          return Boolean(Number(trimmed));
        });
        return arr.length === 1 ? arr[0] : arr;
      };

      // ===== Parse values =====
      const year = toNumber(yearStr, "Year", 2020, 2030);
      const month = toNumber(monthStr, "Month", 1, 12);
      const periodNumber = toNumber(periodNumberStr, "PeriodNumber", 1, 12);
      const reminderDays = toNumber(reminderDaysStr, "ReminderDays");
      const target = toNumber(targetStr, "Target");
      const setAsDefault =
        setAsDefaultStr != null ? Boolean(Number(setAsDefaultStr)) : null;

      const locationIds = toArray(locationIdRaw);
      const active = toBooleanArray(activeRaw);
      const achievement = toArray(achievementRaw);

      // ===== Log for debug =====
      console.log("KPI findAll params:", {
        tenantId,
        page,
        perPage,
        saleId,
        saleName,
        keyword,
        year,
        month,
        periodNumber,
        reminderDays,
        target,
        setAsDefault,
        timePeriod,
        active,
        achievement,
        locationIds,
        assignment,
      });

      // ===== Call service =====
      const [items, total] = await this.svc.findAll(
        tenantId,
        page,
        perPage,
        saleId,
        year,
        locationIds,
        month,
        saleName || keyword,
        periodNumber,
        reminderDays,
        target,
        setAsDefault,
        timePeriod,
        active,
        achievement
      );

      // ===== Response logic =====
      if (assignment === "assigned") {
        return { data: items, meta: { page, perPage, total } };
      }

      const salesWithoutKpi = await this.svc.getSalesWithoutKpi(tenantId);

      if (assignment === "unassigned") {
        return { data: salesWithoutKpi, meta: { page, perPage, total } };
      }

      return {
        data: items,
        salesWithoutKpi,
        assignedKpisCount: items.length,
        meta: { page, perPage, total },
      };
    } catch (err) {
      console.error("Error in KPI findAll controller:", err);
      if (err instanceof BadRequestException) throw err;
      throw new InternalServerErrorException("Unable to fetch KPIs");
    }
  }

  /**
   * Get KPI time remaining - days left to achieve KPI targets
   */
  @Get("time-remaining")
  async getKpiTimeRemaining(
    @Headers("X-Tenant-Id") tenantId: string,
    @Query("saleId") saleId?: string,
    @Query("month") monthStr?: string,
    @Query("year") yearStr?: string
  ) {
    console.log("KPI getKpiTimeRemaining called with parameters:", {
      tenantId,
      saleId,
      monthStr,
      yearStr,
    });
    try {
      // Validation: month và year là bắt buộc
      if (!monthStr || !yearStr) {
        throw new BadRequestException("Month và year là bắt buộc");
      }

      // Parse và validate month
      const month = parseInt(monthStr, 10);
      if (isNaN(month) || month < 1 || month > 12) {
        throw new BadRequestException("Month phải là số từ 1-12");
      }

      // Parse và validate year
      const year = parseInt(yearStr, 10);
      if (isNaN(year) || year < 2020 || year > 2030) {
        throw new BadRequestException("Year phải là số từ 2020-2030");
      }

      return await this.svc.getKpiTimeRemaining(tenantId, saleId, month, year);
    } catch (err) {
      if (err instanceof BadRequestException) {
        throw err;
      }
      throw new InternalServerErrorException(
        "Unable to get KPI time remaining"
      );
    }
  }

  /**
   * Reset popup tracking - clear all popup states
   */
  @Post("reset-popup")
  async resetPopupTracking() {
    try {
      return await this.svc.resetPopupTracking();
    } catch (err) {
      console.error("Error in resetPopupTracking controller:", err);
      throw new InternalServerErrorException("Unable to reset popup tracking");
    }
  }

  /**
   * Find one KPI by tenantId and id
   */
  @Get(":id")
  async findOne(
    @Headers("X-Tenant-Id") tenantId: string,
    @Param("id") id: string
  ) {
    try {
      return await this.svc.findOne(tenantId, id);
    } catch (err) {
      if (err instanceof NotFoundException) {
        throw err;
      }
      throw new InternalServerErrorException("Error retrieving KPI");
    }
  }

  /**
   * Create KPI by tenantId and dto
   */
  @Post()
  async create(
    @Headers("X-Tenant-Id") tenantId: string,
    @Body() dto: CreateKpiDto
  ) {
    try {
      return await this.svc.create(tenantId, dto);
    } catch (err) {
      // if service throw NotFoundException or BadRequestException then keep it
      if (
        err instanceof NotFoundException ||
        err instanceof BadRequestException
      ) {
        throw err;
      }
      console.error("Create KPI error:", err); // Log error detail
      throw new InternalServerErrorException("Unable to create KPI");
    }
  }

  /**
   * Update KPI by tenantId and id
   */
  @Put(":id")
  async update(
    @Headers("X-Tenant-Id") tenantId: string,
    @Param("id") id: string,
    @Body() dto: UpdateKpiDto
  ) {
    try {
      return await this.svc.update(tenantId, id, dto);
    } catch (err) {
      if (
        err instanceof NotFoundException ||
        err instanceof BadRequestException
      ) {
        throw err;
      }
      throw new InternalServerErrorException("Unable to update KPI");
    }
  }

  /**
   * Delete multiple KPIs by filters
   */
  @Delete("bulk")
  async removeBulk(
    @Headers("X-Tenant-Id") tenantId: string,
    @Query("saleId") saleId?: string,
    @Query("locationId") locationId?: string,
    @Query("year") year?: string,
    @Query("month") month?: string,
    @Query("months") months?: string // mảng tháng dạng comma: "1,2,3"
  ) {
    try {
      const result = await this.svc.removeBulk(
        tenantId,
        saleId,
        locationId,
        year ? parseInt(year, 10) : undefined,
        month ? parseInt(month, 10) : undefined,
        months
          ? months
              .split(",")
              .map((m) => parseInt(m.trim(), 10))
              .filter((n) => !isNaN(n))
          : undefined
      );
      return {
        message: "Bulk delete completed successfully",
        deletedCount: result.deletedCount,
      };
    } catch (err) {
      if (err instanceof BadRequestException) {
        throw err;
      }
      throw new InternalServerErrorException("Unable to delete KPIs");
    }
  }

  /**
   * Delete KPI by tenantId and id
   */
  @Delete(":id")
  async remove(
    @Headers("X-Tenant-Id") tenantId: string,
    @Param("id") id: string
  ) {
    try {
      await this.svc.remove(tenantId, id);
      return { message: "Deleted successfully" };
    } catch (err) {
      if (err instanceof NotFoundException) {
        throw err;
      }
      throw new InternalServerErrorException("Unable to delete KPI");
    }
  }

  /**
   * Toggle status by tenantId and id
   */
  @Patch(":id/status")
  async toggleStatus(
    @Headers("X-Tenant-Id") tenantId: string,
    @Param("id") id: string,
    @Body() dto: ToggleStatusDto
  ) {
    try {
      return await this.svc.toggleStatus(tenantId, id, dto);
    } catch (err) {
      if (
        err instanceof NotFoundException ||
        err instanceof BadRequestException
      ) {
        throw err;
      }
      throw new InternalServerErrorException("Unable to change KPI status");
    }
  }

  /**
   * Bulk change KPI status for a sale
   * Updates the tenant_user.kpi_status field instead of individual KPI records
   * This allows users to have different KPI status for different tenants
   * @param tenantId - The tenant ID from headers
   * @param saleId - The sale ID to update KPI status for
   * @param dto - Contains the active status (true/false)
   * @returns Success message with update details
   */
  @Patch("status/by-sale")
  async updateStatusBySale(
    @Headers("X-Tenant-Id") tenantId: string,
    @Query("saleId") saleId: string,
    @Body() dto: ToggleStatusDto
  ): Promise<{ message: string; data: KpiStatusUpdateResult }> {
    try {
      // Input validation
      if (!tenantId) {
        throw new BadRequestException("X-Tenant-Id header is required");
      }
      if (!saleId) {
        throw new BadRequestException("saleId query parameter is required");
      }
      if (typeof dto.active !== "boolean") {
        throw new BadRequestException("active field must be a boolean value");
      }
      const result = await this.svc.updateStatusBySale(
        tenantId,
        saleId,
        dto.active
      );
      return {
        message: `Successfully updated KPI status for sale ${saleId} in tenant ${tenantId} to ${
          dto.active ? "active" : "inactive"
        }`,
        data: result,
      };
    } catch (err) {
      if (err instanceof BadRequestException) {
        throw err;
      }
      throw new InternalServerErrorException(
        `Unable to update KPI status for sale ${saleId}. Please try again later.`
      );
    }
  }

  /**
   * Search KPI by sale name
   */
  @Get("search-by-sale-name")
  async searchBySaleName(
    @Headers("X-Tenant-Id") tenantId: string,
    @Query("saleName") saleName: string,
    @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query("per_page", new DefaultValuePipe(20), ParseIntPipe) perPage: number
  ) {
    try {
      const [items, total] = await this.svc.searchBySaleName(
        tenantId,
        saleName,
        page,
        perPage
      );
      return { data: items, meta: { page, perPage, total } };
    } catch (err) {
      throw new InternalServerErrorException(
        "Unable to search KPIs by sale name"
      );
    }
  }

  /**
   * Import KPI by tenantId and dtos
   */
  @Post("import")
  async importKpis(
    @Headers("X-Tenant-Id") tenantId: string,
    @Body() dtos: CreateKpiDto[]
  ) {
    try {
      const result = await this.svc.importKpis(tenantId, dtos);
      return { message: "Imported successfully", data: result };
    } catch (err) {
      throw new InternalServerErrorException("Unable to import KPIs");
    }
  }

  /**
   * Delete all KPIs by saleId, locationId and tenantId
   */
  @Delete("by-sale")
  async removeBySale(
    @Headers("X-Tenant-Id") tenantId: string,
    @Query("saleId") saleId: string,
    @Query("locationId") locationId?: string
  ) {
    console.log("=== Controller removeBySale called ===");
    console.log("tenantId:", tenantId);
    console.log("saleId:", saleId);
    console.log("locationId:", locationId);

    try {
      const result = await this.svc.removeBySale(tenantId, saleId, locationId);
      console.log("Service result:", result);
      return {
        message: `Successfully deleted ${result.deletedCount} KPI(s)`,
        data: result,
      };
    } catch (err) {
      console.log("Controller error:", err);
      return {
        message: "Error occurred",
        error: err.message,
        data: { deletedCount: 0 },
      };
    }
  }
}
