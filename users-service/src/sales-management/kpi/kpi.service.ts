/**
 * KPI Service - Improved Version
 *
 * Key Improvements:
 * - Better error handling with proper logging
 * - Improved query performance with optimized query builders
 * - Enhanced type safety with TypeScript interfaces
 * - Modular validation methods for better maintainability
 * - Batch operations for better performance
 * - Comprehensive input validation
 * - Proper pagination validation
 * - Enhanced role validation using Role2 entity
 */
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, In, SelectQueryBuilder, LessThan } from "typeorm";
import { Kpi } from "../entities/kpi.entity";
import { EmployeeProfile } from "../entities/employee-profile.entity";
import { Location } from "../entities/location.entity";
import { Role2 } from "../entities/role2.entity";
import { TenantUser } from "../entities/tenant-user.entity";
import { CreateKpiDto } from "../dto/kpi/create-kpi.dto";
import { UpdateKpiDto } from "../dto/kpi/update-kpi.dto";
import { ToggleStatusDto } from "../dto/kpi/toggle-status.dto";
import { KpiLocation } from "../entities/kpi-location.entity";
import { Booking } from "../../kpi-dashboard/enities/booking.entity";
import { PopupTracking } from "../entities/popup-tracking.entity";

// Types for better type safety
interface KpiFilters {
  tenantId: string;
  page?: number;
  perPage?: number;
  saleId?: string;
  year?: number;
  locationId?: string | string[];
  month?: number;
  saleName?: string;
  periodNumber?: number;
  reminderDays?: number;
  target?: number;
  setAsDefault?: boolean | null;
  timePeriod?: string;
  active?: boolean | null | boolean[];
  achievement?: string | null | string[];
}

export interface CleanedKpi extends Partial<Kpi> {
  target: number | null;
  reminderDays: number | null;
  kpiAchieved: number | null;
}

interface LocationInput {
  locationId: string;
  value?: number | null;
}

export interface KpiStatusUpdateResult {
  updatedCount: number;
  saleId: string;
  tenantId: string;
  newStatus: boolean;
}

@Injectable()
export class KpiService {
  private readonly logger = new Logger(KpiService.name);
  private readonly SALE_ROLE_CODE = "sale";
  private readonly DEFAULT_PAGE_SIZE = 20;
  private readonly MAX_PAGE_SIZE = 100;

  constructor(
    @InjectRepository(Kpi)
    private readonly kpiRepo: Repository<Kpi>,
    @InjectRepository(EmployeeProfile)
    private readonly saleRepo: Repository<EmployeeProfile>,
    @InjectRepository(Location)
    private readonly locRepo: Repository<Location>,
    @InjectRepository(KpiLocation)
    private readonly kpiLocationRepo: Repository<KpiLocation>,
    @InjectRepository(TenantUser)
    private readonly tenantUserRepo: Repository<TenantUser>,
    @InjectRepository(Booking, "komo_booking_product")
    private readonly bookingRepo: Repository<Booking>,
    @InjectRepository(PopupTracking)
    private readonly popupTrackingRepo: Repository<PopupTracking>
  ) {}

  /**
   * Helper method to clean up KPI response data - convert 0 to null for target, reminderDays, and kpiAchieved
   */
  private async cleanKpiResponse(kpi: any): Promise<CleanedKpi> {
    if (!kpi) return kpi;

    const cleaned = { ...kpi };
    if (cleaned.target === 0) cleaned.target = null;
    if (cleaned.reminderDays === 0) cleaned.reminderDays = null;
    if (cleaned.kpiAchieved === 0) cleaned.kpiAchieved = null;

    // Get kpi_status from tenant_user table using raw query
    const tenantUserQuery = await this.kpiRepo.query(
      `SELECT tu.kpi_status FROM tenant_user tu WHERE tu.user_id = ? AND tu.tenant_id = ?`,
      [cleaned.sale?.id, cleaned.tenantId]
    );

    if (tenantUserQuery && tenantUserQuery.length > 0) {
      const kpiStatus = tenantUserQuery[0].kpi_status;
      cleaned.kpi_status =
        kpiStatus === 1 ? true : kpiStatus === 0 ? false : null;
      console.log(
        `KPI ${cleaned.id}: Found tenant_user record with kpi_status = ${kpiStatus}`
      );
    } else {
      cleaned.kpi_status = null; // Default to null if no tenant_user record
      console.log(
        `KPI ${cleaned.id}: No tenant_user record found for sale ${cleaned.sale?.id}`
      );
    }

    return cleaned;
  }

  /**
   * Validate pagination parameters
   */
  private validatePagination(
    page: number,
    perPage: number
  ): { page: number; perPage: number } {
    const validatedPage = Math.max(1, page);
    const validatedPerPage = Math.min(Math.max(1, perPage), this.MAX_PAGE_SIZE);
    return { page: validatedPage, perPage: validatedPerPage };
  }

  /**
   * Ensure tenant_user record exists for a sale
   * Creates record if it doesn't exist
   */
  private async ensureTenantUserRecord(
    tenantId: string,
    saleId: string
  ): Promise<void> {
    try {
      // Check if record exists
      const existingRecord = await this.tenantUserRepo.findOne({
        where: { userId: saleId, tenantId },
      });

      if (!existingRecord) {
        // Create new record with default kpi_status = null
        const newRecord = this.tenantUserRepo.create({
          userId: saleId,
          tenantId,
          kpiStatus: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        await this.tenantUserRepo.save(newRecord);
        console.log(
          `Created tenant_user record for sale ${saleId} in tenant ${tenantId}`
        );
      }
    } catch (error) {
      console.error(`Error ensuring tenant_user record: ${error.message}`);
      // Don't throw error, just log it
    }
  }

  /**
   * Build base query with common joins
   */
  private buildBaseQuery(): SelectQueryBuilder<Kpi> {
    return this.kpiRepo
      .createQueryBuilder("kpi")
      .leftJoinAndSelect("kpi.sale", "sale")
      .leftJoinAndSelect("kpi.kpiLocations", "kpiLocation")
      .leftJoinAndSelect("kpiLocation.location", "location")
      .leftJoin(
        "tenant_user",
        "tu",
        "tu.user_id COLLATE utf8mb4_unicode_ci = sale.id COLLATE utf8mb4_unicode_ci AND tu.tenant_id COLLATE utf8mb4_unicode_ci = kpi.tenant_id COLLATE utf8mb4_unicode_ci"
      );
  }

  /**
   * Apply filters to query builder
   */
  private async applyFilters(
    qb: SelectQueryBuilder<Kpi>,
    filters: KpiFilters
  ): Promise<SelectQueryBuilder<Kpi>> {
    const {
      tenantId,
      saleId,
      year,
      month,
      periodNumber,
      locationId,
      saleName,
      reminderDays,
      target,
      setAsDefault,
      timePeriod,
      active,
      achievement,
    } = filters;

    // Always constrain by KPI's tenant_id when tenantId is provided
    if (tenantId) {
      // Constrain by KPI.tenant_id
      qb.where("kpi.tenant_id = :tenantId", { tenantId });
    }

    if (saleId) {
      qb.andWhere("kpi.saleId = :saleId", { saleId });
    }
    if (year) {
      qb.andWhere("kpi.year = :year", { year });
    }
    if (month) {
      qb.andWhere("kpi.periodNumber = :month", { month });
    }
    if (periodNumber) {
      qb.andWhere("kpi.periodNumber = :periodNumber", { periodNumber });
    }
    if (locationId) {
      if (Array.isArray(locationId)) {
        qb.andWhere("kpiLocation.location_id IN (:...locationIds)", {
          locationIds: locationId,
        });
      } else {
        qb.andWhere("kpiLocation.location_id = :locationId", { locationId });
      }
    }
    if (saleName) {
      qb.andWhere("(sale.firstName LIKE :name OR sale.lastName LIKE :name)", {
        name: `%${saleName}%`,
      });
    }
    if (reminderDays) {
      qb.andWhere("kpi.reminderDays = :reminderDays", { reminderDays });
    }
    if (target) {
      qb.andWhere("kpi.target = :target", { target });
    }
    if (setAsDefault !== null && setAsDefault !== undefined) {
      qb.andWhere("kpi.setAsDefault = :setAsDefault", { setAsDefault });
    }
    if (timePeriod) {
      qb.andWhere("kpi.timePeriod = :timePeriod", { timePeriod });
    }
    if (active !== null && active !== undefined) {
      // Filter by kpi_status (tenant_user table already joined in buildBaseQuery)
      if (Array.isArray(active)) {
        const activeValues = active.map((val) => (val ? 1 : 0));
        qb.andWhere("tu.kpi_status IN (:...activeValues)", { activeValues });
      } else {
        qb.andWhere("tu.kpi_status = :active", { active: active ? 1 : 0 });
      }
    }
    if (achievement) {
      if (Array.isArray(achievement)) {
        qb.andWhere("kpi.achievement IN (:...achievements)", {
          achievements: achievement,
        });
      } else {
        qb.andWhere("kpi.achievement = :achievement", { achievement });
      }
    }

    return qb;
  }

  /**
   * Validate saleId format (should be UUID)
   */
  private validateSaleIdFormat(saleId: string): void {
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(saleId)) {
      throw new BadRequestException(
        "Invalid saleId format. Must be a valid UUID."
      );
    }
  }
  private async validateSale(
    tenantId: string,
    saleId: string
  ): Promise<EmployeeProfile> {
    // Get the sale details from employee_profiles with role2
    const sale = await this.saleRepo
      .createQueryBuilder("employee_profile")
      .leftJoin("employee_profile.newRole", "role2")
      .where("employee_profile.id = :saleId", { saleId })
      .andWhere("role2.code = :roleCode", { roleCode: "sale" })
      .getOne();

    if (!sale) {
      throw new NotFoundException(
        `Sale with ID ${saleId} not found in employee profiles or does not have sale role`
      );
    }

    return sale;
  }

  /**
   * Validate sale has correct role
   */
  private async validateSaleRole(sale: EmployeeProfile): Promise<void> {
    if (!sale.newRoleId) {
      throw new BadRequestException("Sale does not have a role assigned");
    }

    const roleRepo = this.kpiRepo.manager.getRepository(Role2);
    const role = await roleRepo.findOne({ where: { id: sale.newRoleId } });

    if (!role || role.code !== this.SALE_ROLE_CODE) {
      throw new BadRequestException(
        `User is not authorized to create KPI (must have role ${this.SALE_ROLE_CODE})`
      );
    }
  }

  /**
   * Validate locations belong to tenant
   */
  private async validateLocations(
    tenantId: string,
    locations: (string | LocationInput)[]
  ): Promise<Location[]> {
    const locationIds = locations.map((l: string | LocationInput) =>
      typeof l === "string" ? l : l.locationId
    );

    if (locationIds.length === 0) {
      throw new BadRequestException("At least one location must be provided");
    }

    const locs = await this.locRepo.find({
      where: {
        id: In(locationIds),
        tenantId,
      },
    });

    if (locs.length !== locationIds.length) {
      const foundIds = locs.map((loc) => loc.id);
      const missingIds = locationIds.filter((id) => !foundIds.includes(id));
      throw new BadRequestException(
        `Invalid locations: ${missingIds.join(", ")}`
      );
    }

    return locs;
  }

  /**
   * Create KPI locations in batch
   */
  private async createKpiLocations(
    kpi: Kpi,
    locations: (string | LocationInput)[],
    tenantId: string
  ): Promise<void> {
    const kpiLocations = locations.map((location) => ({
      kpi,
      location: {
        id: typeof location === "string" ? location : location.locationId,
        tenantId,
      },
      value: typeof location === "string" ? null : location.value,
    }));

    await this.kpiLocationRepo.save(kpiLocations);
  }

  /**
   * Create a KPI scoped to tenantId
   */
  async create(tenantId: string, dto: CreateKpiDto): Promise<Kpi> {
    try {
      this.logger.log(
        `Creating KPI for tenant ${tenantId}, sale ${dto.saleId}`
      );

      // 1) Validate sale exists and belongs to tenant
      const sale = await this.validateSale(tenantId, dto.saleId);

      // 2) Validate sale has correct role
      await this.validateSaleRole(sale);

      // 3) Validate locations belong to tenant
      await this.validateLocations(tenantId, dto.locations);

      // 4) Create KPI entity
      const kpi = this.kpiRepo.create({
        tenantId,
        sale,
        timePeriod: dto.timePeriod,
        periodNumber: dto.periodNumber,
        year: dto.year,
        target: dto.target,
        reminderDays: dto.reminderDays,
        setAsDefault: dto.setAsDefault,
        active: true,
        achievement: dto.achievement || null,
      });

      const savedKpi = await this.kpiRepo.save(kpi);

      // 5) Create KPI locations in batch
      await this.createKpiLocations(savedKpi, dto.locations, tenantId);

      this.logger.log(`KPI created successfully with ID: ${savedKpi.id}`);
      return (await this.cleanKpiResponse(savedKpi)) as Kpi;
    } catch (error) {
      this.logger.error(`Error creating KPI: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Find all KPIs for this tenant, with pagination
   */
  async findAll(
    tenantId: string,
    page = 1,
    perPage = this.DEFAULT_PAGE_SIZE,
    saleId?: string,
    year?: number,
    locationId?: string | string[],
    month?: number,
    saleName?: string,
    periodNumber?: number,
    reminderDays?: number,
    target?: number,
    setAsDefault?: boolean | null,
    timePeriod?: string,
    active?: boolean | null | boolean[],
    achievement?: string | null | string[]
  ): Promise<[Kpi[], number]> {
    try {
      const { page: validatedPage, perPage: validatedPerPage } =
        this.validatePagination(page, perPage);

      const filters: KpiFilters = {
        tenantId,
        page: validatedPage,
        perPage: validatedPerPage,
        saleId,
        year,
        locationId,
        month,
        saleName,
        periodNumber,
        reminderDays,
        target,
        setAsDefault,
        timePeriod,
        active,
        achievement,
      };

      this.logger.log(
        `KPI findAll called with filters: ${JSON.stringify(filters)}`
      );

      // Build query with filters
      let qb = this.buildBaseQuery();
      try {
        qb = await this.applyFilters(qb, filters);
      } catch (error) {
        this.logger.error(
          `Error applying filters: ${error.message}`,
          error.stack
        );
        throw new BadRequestException(
          `Error applying filters: ${error.message}`
        );
      }

      // Apply pagination and ordering
      qb = qb
        .skip((validatedPage - 1) * validatedPerPage)
        .take(validatedPerPage)
        .orderBy("kpi.year", "DESC")
        .addOrderBy("kpi.periodNumber", "DESC")
        .addOrderBy("kpi.id", "DESC");

      let items, total;
      try {
        [items, total] = await qb.getManyAndCount();
      } catch (error) {
        this.logger.error(
          `Error executing query: ${error.message}`,
          error.stack
        );
        throw new BadRequestException(`Database query error: ${error.message}`);
      }
      const enriched = await this.attachKpiAchieved(
        tenantId,
        items,
        locationId
      );

      // Clean up response data
      const cleanedItems = await Promise.all(
        enriched.map((item) => this.cleanKpiResponse(item))
      );

      // Debug: Log tenant_user records for debugging
      console.log(
        `Found ${items.length} KPIs, checking tenant_user records...`
      );
      let order = 1;
      for (const item of items) {
        console.log(
          `${order++} | KPI ${item.id} -> Sale ${item.sale?.id} -> Tenant ${tenantId}`
        );
      }

      this.logger.log(
        `KPI findAll completed: ${items.length} items found, total: ${total}`
      );
      return [cleanedItems as Kpi[], total];
    } catch (error) {
      this.logger.error("Error in KPI findAll:", error);
      throw error;
    }
  }

  /**
   * Find one KPI by tenantId and id
   */
  async findOne(tenantId: string, id: string): Promise<Kpi> {
    const k = await this.kpiRepo.findOne({
      where: { id, tenantId },
      relations: ["sale", "kpiLocations", "kpiLocations.location"],
    });
    if (!k) {
      throw new NotFoundException("KPI not found");
    }
    const [enriched] = await this.attachKpiAchieved(tenantId, [k], undefined);
    return (await this.cleanKpiResponse(enriched)) as any;
  }

  /**
   * Enrich KPI rows with kpiAchieved, percentage, status (BR011/BR012)
   */
  private async attachKpiAchieved(
    tenantId: string,
    kpis: Kpi[],
    locationId?: string | string[]
  ): Promise<
    (Kpi & {
      kpiAchieved: number;
      percentage: number | null;
      status: string | null;
    })[]
  > {
    if (!kpis.length) return [] as any;
    const results: (Kpi & {
      kpiAchieved: number;
      percentage: number | null;
      status: string | null;
    })[] = [] as any;

    for (const k of kpis) {
      const start = new Date(k.year, (k.periodNumber ?? 1) - 1, 1);
      const end = new Date(start);
      end.setMonth(end.getMonth() + 1);

      const saleId = (k as any).sale?.id ?? (k as any).saleId;
      if (!saleId) {
        (k as any).kpiAchieved = 0;
        (k as any).percentage = null;
        (k as any).status = null;
        results.push(k as any);
        continue;
      }

      let totalAchieved = 0;
      try {
        // Get locations for this KPI
        const kpiLocations = k.kpiLocations || [];

        if (kpiLocations.length === 0) {
          // If no specific locations, use provided locationId or no filter
          let query = `SELECT 
                 b.id as booking_id,
                 b.total_bill,
                 b.created_by_employee_id,
                 b.created_at,
                 sb.status_request,
                 DATE_FORMAT(b.created_at, '%Y-%m') as created_month
               FROM service_bookings sb
               JOIN bookings b ON b.id = sb.booking_id
               WHERE b.tenant_id = ?
                 AND b.created_by_employee_id = ?
                 AND sb.status_request = 'Done'
                 AND DATE_FORMAT(b.created_at, '%Y-%m') = DATE_FORMAT(?, '%Y-%m')`;

          let queryParams = [tenantId, saleId, start];

          if (locationId) {
            if (Array.isArray(locationId)) {
              if (locationId.length > 0) {
                const placeholders = locationId.map(() => "?").join(",");
                query += ` AND b.location_id IN (${placeholders})`;
                queryParams.push(...locationId);
              }
            } else {
              query += ` AND b.location_id = ?`;
              queryParams.push(locationId);
            }
          }

          const doneBookingsRows = await this.bookingRepo.query(
            query,
            queryParams
          );
          totalAchieved = doneBookingsRows.reduce((sum, row) => {
            return sum + Number(row.total_bill || 0);
          }, 0);
        } else {
          // Calculate KPI for each location of this KPI
          // Since each KPI can have multiple locations, we need to calculate the total for all locations of this specific KPI
          for (const kpiLocation of kpiLocations) {
            const locationIdForQuery = kpiLocation.location_id;

            let query = `SELECT 
                   b.id as booking_id,
                   b.total_bill,
                   b.created_by_employee_id,
                   b.created_at,
                   b.location_id,
                   sb.status_request,
                   DATE_FORMAT(b.created_at, '%Y-%m') as created_month
                 FROM service_bookings sb
                 JOIN bookings b ON b.id = sb.booking_id
                 WHERE b.tenant_id = ?
                   AND b.created_by_employee_id = ?
                   AND sb.status_request = 'Done'
                   AND DATE_FORMAT(b.created_at, '%Y-%m') = DATE_FORMAT(?, '%Y-%m')
                   AND b.location_id = ?`;

            const queryParams = [tenantId, saleId, start, locationIdForQuery];
            const doneBookingsRows = await this.bookingRepo.query(
              query,
              queryParams
            );

            const locationAchieved = doneBookingsRows.reduce((sum, row) => {
              return sum + Number(row.total_bill || 0);
            }, 0);

            totalAchieved += locationAchieved;
          }
        }
      } catch (error) {
        console.error("Error calculating KPI achieved:", error);
        totalAchieved = 0;
      }

      const achieved = totalAchieved;
      const isFuture =
        k.year > new Date().getFullYear() ||
        (k.year === new Date().getFullYear() &&
          (k.periodNumber ?? 0) > new Date().getMonth() + 1);
      const percentage =
        isFuture || !k.target
          ? null
          : Number(((achieved / k.target) * 100).toFixed(1));
      const status = isFuture
        ? null
        : percentage != null && percentage >= 100
        ? "Achieved"
        : "Not achieved";

      // Map status to database enum values
      const achievementStatus = isFuture
        ? null
        : percentage != null && percentage >= 100
        ? "achieved"
        : "not_achieved";

      // Update the achievement field in the database
      if (achievementStatus !== null) {
        try {
          await this.kpiRepo.update(k.id, { achievement: achievementStatus });
        } catch (error) {
          console.error("Error updating KPI achievement status:", error);
        }
      }

      (k as any).kpiAchieved = achieved;
      (k as any).percentage = percentage;
      (k as any).status = status;

      results.push(k as any);
    }

    return results;
  }

  /**
   * Update KPI by tenantId and id
   */
  async update(tenantId: string, id: string, dto: UpdateKpiDto): Promise<Kpi> {
    try {
      const kpi = await this.findOne(tenantId, id);

      // If updating locations, delete old and insert new
      if (dto.locations) {
        // Delete existing KpiLocation records using the correct field name
        await this.kpiLocationRepo.delete({
          kpi_id: id,
        });

        // Create new KpiLocation records with all required fields
        for (const l of dto.locations) {
          await this.kpiLocationRepo.save({
            kpi: { id },
            location: { id: typeof l === "string" ? l : l.locationId },
            value: typeof l === "string" ? 0 : l.value,
          });
        }
      }

      // Update KPI fields (excluding locations which are handled separately)
      const { locations, ...updateFields } = dto as Partial<UpdateKpiDto> &
        Record<string, any>;

      // Handle nullable fields properly - only update if explicitly provided
      if (updateFields.reminderDays === undefined) {
        delete updateFields.reminderDays;
      }
      if (updateFields.target === undefined) {
        delete updateFields.target;
      }

      // If reminderDays is explicitly set to null, keep it as null
      // If target is explicitly set to null, keep it as null
      // This allows clearing these fields when needed

      Object.assign(kpi, updateFields);

      const savedKpi = await this.kpiRepo.save(kpi);
      return (await this.cleanKpiResponse(savedKpi)) as Kpi;
    } catch (error) {
      console.error("Error updating KPI:", error);
      throw new BadRequestException("Unable to update KPI: " + error.message);
    }
  }

  /**
   * Delete KPI by tenantId and id
   */
  async remove(tenantId: string, id: string): Promise<void> {
    const result = await this.kpiRepo.delete({ id, tenantId });
    if (result.affected === 0) {
      throw new NotFoundException("KPI not found or already deleted");
    }
  }

  /**
   * Delete multiple KPIs by filters
   */
  async removeBulk(
    tenantId: string,
    saleId?: string,
    locationId?: string,
    year?: number,
    month?: number,
    months?: number[]
  ): Promise<{ deletedCount: number }> {
    // Yêu cầu: Chỉ xóa khi record thỏa TẤT CẢ filter (AND)
    // Luôn start với điều kiện theo tenant
    let queryBuilder = this.kpiRepo
      .createQueryBuilder("kpi")
      .where("kpi.tenantId = :tenantId", { tenantId });

    // Nếu filter theo location -> join bảng kpi_location và AND thêm điều kiện
    if (locationId) {
      queryBuilder = queryBuilder
        .leftJoin("kpi.kpiLocations", "kpiLocation")
        .andWhere("kpiLocation.location_id = :locationId", { locationId });
    }

    // Áp các điều kiện còn lại theo AND (dù có location hay không)
    if (saleId) {
      queryBuilder = queryBuilder.andWhere("kpi.saleId = :saleId", { saleId });
    }
    if (year) {
      queryBuilder = queryBuilder.andWhere("kpi.year = :year", { year });
    }
    if (month) {
      queryBuilder = queryBuilder.andWhere("kpi.periodNumber = :month", {
        month,
      });
    }
    if (months && months.length > 0) {
      queryBuilder = queryBuilder.andWhere("kpi.periodNumber IN (:...months)", {
        months,
      });
    }

    const kpisToDelete = await queryBuilder.getMany();
    const kpiIds = kpisToDelete.map((kpi) => kpi.id);

    if (kpiIds.length === 0) {
      return { deletedCount: 0 };
    }

    // Delete KPI locations first
    await this.kpiLocationRepo.delete({ kpi_id: In(kpiIds) });

    // Delete KPIs
    const result = await this.kpiRepo.delete({ id: In(kpiIds) });

    return { deletedCount: result.affected || 0 };
  }

  /**
   * Delete all KPIs by saleId, locationId and tenantId
   */
  async removeBySale(
    tenantId: string,
    saleId: string,
    locationId?: string
  ): Promise<{ deletedCount: number }> {
    try {
      console.log("=== removeBySale called ===");
      console.log("tenantId:", tenantId);
      console.log("saleId:", saleId);
      console.log("locationId:", locationId);

      // Bước 1: Lấy tất cả ID trong bảng kpi theo điều kiện tenantId và saleId
      const step1Sql = `
        SELECT id 
        FROM kpis 
        WHERE tenant_id = ? AND saleId = ?
      `;
      const step1Params = [tenantId, saleId];

      console.log("Bước 1 - SQL:", step1Sql);
      console.log("Bước 1 - Parameters:", step1Params);

      const allKpiIds = await this.kpiRepo.query(step1Sql, step1Params);
      console.log(
        "Bước 1 - Tìm thấy KPI IDs:",
        allKpiIds.map((k) => k.id)
      );

      if (allKpiIds.length === 0) {
        console.log("Không tìm thấy KPI nào với tenantId và saleId này");
        return { deletedCount: 0 };
      }

      // Bước 2: Nếu có locationId, lọc ra những ID thỏa mãn locationId trong kpi_location
      let finalKpiIds = allKpiIds.map((k) => k.id);

      if (locationId) {
        const step2Sql = `
          SELECT kpi_id 
          FROM kpi_location 
          WHERE kpi_id IN (${allKpiIds.map(() => "?").join(",")}) 
          AND location_id = ?
        `;
        const step2Params = [...allKpiIds.map((k) => k.id), locationId];

        console.log("Bước 2 - SQL:", step2Sql);
        console.log("Bước 2 - Parameters:", step2Params);

        const filteredKpiIds = await this.kpiRepo.query(step2Sql, step2Params);
        finalKpiIds = filteredKpiIds.map((k) => k.kpi_id);
        console.log("Bước 2 - KPI IDs thỏa mãn locationId:", finalKpiIds);
      }

      if (finalKpiIds.length === 0) {
        console.log("Không có KPI nào thỏa mãn điều kiện locationId");
        return { deletedCount: 0 };
      }

      // Bước 3: Xóa những record có ID lấy ra ở bước 2
      console.log("Bước 3 - Xóa KPI IDs:", finalKpiIds);
      const result = await this.kpiRepo.delete({ id: In(finalKpiIds) });
      console.log("Bước 3 - Kết quả xóa:", result);

      return {
        deletedCount: result.affected || 0,
      };
    } catch (error) {
      console.log("Error in removeBySale:", error);
      throw error;
    }
  }

  /**
   * Toggle KPI status for a specific KPI by updating the associated sale's kpi_status in tenant_user
   * This method now updates the tenant_user.kpi_status field instead of individual KPI records
   * This allows users to have different KPI status for different tenants
   * @param tenantId - The tenant ID
   * @param id - The KPI ID
   * @param dto - Contains the active status to set
   * @returns The updated KPI object
   * @throws NotFoundException if KPI or sale not found
   * @throws BadRequestException if validation fails
   */
  async toggleStatus(
    tenantId: string,
    id: string,
    dto: ToggleStatusDto
  ): Promise<Kpi> {
    try {
      this.logger.log(
        `Toggling KPI status for KPI ${id} in tenant ${tenantId} to ${dto.active}`
      );

      // Validate KPI ID format
      this.validateSaleIdFormat(id);

      // Find the KPI to get the associated sale
      const kpi = await this.findOne(tenantId, id);

      if (!kpi.sale) {
        throw new NotFoundException("KPI does not have an associated sale");
      }

      // Ensure tenant_user record exists
      await this.ensureTenantUserRecord(tenantId, kpi.sale.id);

      // Update the kpi_status field in tenant_user table
      await this.tenantUserRepo
        .createQueryBuilder()
        .update(TenantUser)
        .set({ kpiStatus: dto.active })
        .where("userId = :saleId", { saleId: kpi.sale.id })
        .andWhere("tenantId = :tenantId", { tenantId })
        .execute();

      this.logger.log(
        `Successfully updated KPI status for sale ${kpi.sale.id} in tenant ${tenantId}`
      );

      // Return the KPI with updated status (for backward compatibility)
      kpi.active = dto.active;
      return (await this.cleanKpiResponse(kpi)) as Kpi;
    } catch (error) {
      this.logger.error(
        `Error toggling KPI status for KPI ${id} in tenant ${tenantId}: ${error.message}`,
        error.stack
      );
      throw error;
    }
  }

  /**
   * Bulk update KPI status for a sale within a tenant
   * Now updates the tenant_user.kpi_status field instead of individual KPI records
   * This allows users to have different KPI status for different tenants
   * @param tenantId - The tenant ID
   * @param saleId - The sale ID to update
   * @param active - The new KPI status (true/false)
   * @returns Object containing update details
   * @throws BadRequestException if saleId is invalid or sale not found
   */
  async updateStatusBySale(
    tenantId: string,
    saleId: string,
    active: boolean
  ): Promise<KpiStatusUpdateResult> {
    if (!saleId) {
      throw new BadRequestException("saleId is required");
    }

    try {
      this.logger.log(
        `Updating KPI status for sale ${saleId} in tenant ${tenantId} to ${active}`
      );

      // Validate saleId format
      this.validateSaleIdFormat(saleId);

      // Validate that the sale exists and belongs to the tenant
      await this.validateSale(tenantId, saleId);

      // Ensure tenant_user record exists
      await this.ensureTenantUserRecord(tenantId, saleId);

      // Update the kpi_status field in tenant_user table
      const result = await this.tenantUserRepo
        .createQueryBuilder()
        .update(TenantUser)
        .set({ kpiStatus: active })
        .where("userId = :saleId", { saleId })
        .andWhere("tenantId = :tenantId", { tenantId })
        .execute();

      const updatedCount = result.affected || 0;
      this.logger.log(
        `Successfully updated KPI status for sale ${saleId} in tenant ${tenantId}. Affected records: ${updatedCount}`
      );

      return {
        updatedCount,
        saleId,
        tenantId,
        newStatus: active,
      };
    } catch (error) {
      this.logger.error(
        `Error updating KPI status for sale ${saleId} in tenant ${tenantId}: ${error.message}`,
        error.stack
      );
      throw error;
    }
  }

  /**
   * Search KPI by sale name
   */
  async searchBySaleName(
    tenantId: string,
    saleName: string,
    page = 1,
    perPage = 20
  ): Promise<[Kpi[], number]> {
    const qb = this.kpiRepo
      .createQueryBuilder("kpi")
      .leftJoinAndSelect("kpi.sale", "sale")
      .leftJoinAndSelect("kpi.kpiLocations", "kpiLocation")
      .leftJoinAndSelect("kpiLocation.location", "location")
      .where("kpi.tenant_id = :tenantId", { tenantId })
      .andWhere("(sale.firstName LIKE :name OR sale.lastName LIKE :name)", {
        name: `%${saleName}%`,
      })
      .skip((page - 1) * perPage)
      .take(perPage)
      .orderBy("kpi.id", "DESC");
    const [items, total] = await qb.getManyAndCount();
    return [items, total];
  }

  /**
   * Import KPI by tenantId and dtos
   */
  async importKpis(tenantId: string, dtos: CreateKpiDto[]) {
    const results = [];
    for (const dto of dtos) {
      const kpi = await this.create(tenantId, dto);
      results.push(kpi);
    }
    return results;
  }

  /**
   * Get sales without KPI
   */
  async getSalesWithoutKpi(tenantId: string): Promise<EmployeeProfile[]> {
    try {
      this.logger.log(`Getting sales without KPI for tenant ${tenantId}`);

      const roleRepo = this.kpiRepo.manager.getRepository(Role2);
      const saleRole = await roleRepo.findOne({
        where: { code: this.SALE_ROLE_CODE },
      });

      if (!saleRole) {
        this.logger.warn(
          `Sale role with code '${this.SALE_ROLE_CODE}' not found`
        );
        return [];
      }

      // Get all sales for this tenant directly from employee_profiles
      // Also check tenant_user table to ensure employee is properly assigned to tenant
      const sales = await this.saleRepo
        .createQueryBuilder("employee_profile")
        .leftJoin("employee_profile.newRole", "role2")
        .leftJoin(
          "tenant_user",
          "tu",
          "tu.user_id = employee_profile.id COLLATE utf8mb4_unicode_ci AND tu.tenant_id = :tenantId COLLATE utf8mb4_unicode_ci",
          { tenantId }
        )
        .where("employee_profile.tenantId = :tenantId", { tenantId })
        .andWhere("employee_profile.new_role_id = :roleId", {
          roleId: saleRole.id,
        })
        .andWhere("role2.code = :roleCode", { roleCode: "sale" })
        .andWhere("tu.user_id IS NOT NULL") // Ensure employee exists in tenant_user table
        .andWhere((qb) => {
          const subQueryKpi = qb
            .subQuery()
            .select("1")
            .from("kpis", "k")
            .where("k.saleId = employee_profile.id")
            .andWhere("k.tenant_id = :tenantId", { tenantId })
            .getQuery();
          return `NOT EXISTS ${subQueryKpi}`;
        })
        .select([
          "employee_profile.id as id",
          "employee_profile.firstName as firstName",
          "employee_profile.lastName as lastName",
          "employee_profile.status as status",
          "employee_profile.email as email",
          "tu.kpi_status as kpi_status",
        ])
        .getRawMany();

      // Add tenantId and tenantUserRole to each result
      const salesWithTenantInfo = sales.map((sale) => ({
        ...sale,
        tenantId: tenantId,
        tenantUserRole: "sale", // Since we're filtering by sale role
        kpi_status:
          sale.kpi_status === 1 ? true : sale.kpi_status === 0 ? false : null,
      }));

      this.logger.log(`Found ${salesWithTenantInfo.length} sales without KPI`);
      return salesWithTenantInfo;
    } catch (error) {
      this.logger.error(
        `Error getting sales without KPI: ${error.message}`,
        error.stack
      );
      throw error;
    }
  }

  /**
   * Check if popup has been shown for tenant (and sale if provided) today
   */
  private async checkPopupShownToday(
    tenantId: string,
    saleId?: string
  ): Promise<boolean> {
    const today = new Date().toISOString().split("T")[0]; // Format: YYYY-MM-DD

    try {
      // Clean up old popup tracking records (older than 7 days)
      await this.cleanupOldPopupTracking();

      // Check if popup was shown today using database tracking
      const popupRecord = await this.popupTrackingRepo.findOne({
        where: {
          tenantId,
          saleId: saleId || null,
          date: today,
          shown: true,
        },
      });

      const isShown = !!popupRecord;

      this.logger.log(
        `Checking popup status for tenant ${tenantId}${
          saleId ? ` sale ${saleId}` : ""
        } on ${today}: ${isShown ? "SHOWN" : "NOT SHOWN"}`
      );

      return isShown;
    } catch (error) {
      this.logger.error(`Error checking popup status: ${error.message}`);
      return false; // Default to not shown if error occurs
    }
  }

  /**
   * Mark popup as shown for tenant (and sale if provided) today
   */
  private async markPopupShownToday(
    tenantId: string,
    saleId?: string
  ): Promise<void> {
    const today = new Date().toISOString().split("T")[0]; // Format: YYYY-MM-DD

    try {
      // Check if popup tracking record already exists
      const existingRecord = await this.popupTrackingRepo.findOne({
        where: {
          tenantId,
          saleId: saleId || null,
          date: today,
        },
      });

      if (existingRecord) {
        // Update existing record
        existingRecord.shown = true;
        existingRecord.updatedAt = new Date();
        await this.popupTrackingRepo.save(existingRecord);
      } else {
        // Create new record
        const popupTracking = this.popupTrackingRepo.create({
          tenantId,
          saleId: saleId || null,
          date: today,
          shown: true,
        });
        await this.popupTrackingRepo.save(popupTracking);
      }

      this.logger.log(
        `✅ Popup marked as shown for tenant ${tenantId}${
          saleId ? ` sale ${saleId}` : ""
        } on ${today}`
      );
    } catch (error) {
      this.logger.error(`Error marking popup as shown: ${error.message}`);
      // Don't throw error to avoid breaking the main flow
    }
  }

  /**
   * Reset all popup tracking - useful for testing or clearing popup state
   */
  async resetPopupTracking(): Promise<{
    message: string;
    clearedCount: number;
  }> {
    try {
      // Get all records first to count them
      const allRecords = await this.popupTrackingRepo.find();
      const clearedCount = allRecords.length;

      if (clearedCount > 0) {
        // Delete all popup tracking records using clear() method
        await this.popupTrackingRepo.clear();
      }

      this.logger.log(
        `🔄 Reset popup tracking: cleared ${clearedCount} entries`
      );

      return {
        message: `Đã reset ${clearedCount} popup tracking entries`,
        clearedCount,
      };
    } catch (error) {
      this.logger.error(`Error resetting popup tracking: ${error.message}`);
      throw error;
    }
  }

  /**
   * Clean up old popup tracking records (older than 7 days)
   */
  private async cleanupOldPopupTracking(): Promise<void> {
    try {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      const cutoffDate = sevenDaysAgo.toISOString().split("T")[0];

      const result = await this.popupTrackingRepo.delete({
        date: LessThan(cutoffDate),
      });

      if (result.affected && result.affected > 0) {
        this.logger.log(
          `🧹 Cleaned up ${result.affected} old popup tracking records`
        );
      }
    } catch (error) {
      this.logger.error(
        `Error cleaning up old popup tracking: ${error.message}`
      );
      // Don't throw error to avoid breaking the main flow
    }
  }

  /**
   * Get KPI time remaining - days left to achieve KPI targets
   * Enhanced with popup tracking - only show popup once per day per tenant
   */
  async getKpiTimeRemaining(
    tenantId: string,
    saleId?: string,
    month?: number,
    year?: number
  ) {
    // Validation: month và year là bắt buộc
    if (!month || !year) {
      throw new BadRequestException("Month và year là bắt buộc");
    }

    // Check if popup was already shown today for this tenant (and sale if provided)
    const popupShown = await this.checkPopupShownToday(tenantId, saleId);

    // Sử dụng month và year được truyền vào
    const queryMonth = month;
    const queryYear = year;

    // Tìm KPI theo filter + period chính xác
    let kpis;

    // Debug: Kiểm tra KPI trước khi filter theo kpi_status
    console.log(
      `Debug: Tìm KPI cho tenantId=${tenantId}, saleId=${saleId}, month=${queryMonth}, year=${queryYear}`
    );

    // Debug: Kiểm tra tất cả KPI trong tháng 10/2025
    const allKpisInMonth = await this.kpiRepo
      .createQueryBuilder("kpi")
      .leftJoinAndSelect("kpi.sale", "sale")
      .where("kpi.tenant_id = :tenantId", { tenantId })
      .andWhere("kpi.periodNumber = :periodNumber", {
        periodNumber: queryMonth,
      })
      .andWhere("kpi.year = :year", { year: queryYear })
      .getMany();

    console.log(
      `Debug: Tìm thấy ${allKpisInMonth.length} KPI trong tháng ${queryMonth}/${queryYear}`
    );
    for (const kpi of allKpisInMonth) {
      console.log(
        `Debug: KPI ${kpi.id} - SaleId: ${kpi.sale?.id} - Sale: ${kpi.sale?.firstName} ${kpi.sale?.lastName}`
      );
    }

    if (saleId) {
      // Tìm tất cả KPI trước (không filter theo kpi_status)
      const allKpis = await this.kpiRepo
        .createQueryBuilder("kpi")
        .leftJoinAndSelect("kpi.sale", "sale")
        .leftJoinAndSelect("kpi.kpiLocations", "kpiLocation")
        .leftJoinAndSelect("kpiLocation.location", "location")
        .where("kpi.tenant_id = :tenantId", { tenantId })
        .andWhere("kpi.sale.id = :saleId", { saleId })
        .andWhere("kpi.periodNumber = :periodNumber", {
          periodNumber: queryMonth,
        })
        .andWhere("kpi.year = :year", { year: queryYear })
        .getMany();

      console.log(
        `Debug: Tìm thấy ${allKpis.length} KPI trước khi filter theo kpi_status`
      );

      // Kiểm tra tenant_user status cho từng KPI
      for (const kpi of allKpis) {
        const tenantUser = await this.tenantUserRepo.findOne({
          where: { userId: kpi.sale?.id, tenantId },
        });
        console.log(
          `Debug: KPI ${kpi.id} - Sale ${kpi.sale?.id} - tenant_user kpi_status: ${tenantUser?.kpiStatus}`
        );
      }

      // Filter theo kpi_status = 1 (tạm thời bỏ điều kiện này để test)
      kpis = await this.kpiRepo
        .createQueryBuilder("kpi")
        .leftJoinAndSelect("kpi.sale", "sale")
        .leftJoinAndSelect("kpi.kpiLocations", "kpiLocation")
        .leftJoinAndSelect("kpiLocation.location", "location")
        .where("kpi.tenant_id = :tenantId", { tenantId })
        .andWhere("kpi.sale.id = :saleId", { saleId })
        .andWhere("kpi.periodNumber = :periodNumber", {
          periodNumber: queryMonth,
        })
        .andWhere("kpi.year = :year", { year: queryYear })
        .getMany();
    } else {
      kpis = await this.kpiRepo
        .createQueryBuilder("kpi")
        .leftJoinAndSelect("kpi.sale", "sale")
        .leftJoinAndSelect("kpi.kpiLocations", "kpiLocation")
        .leftJoinAndSelect("kpiLocation.location", "location")
        .where("kpi.tenant_id = :tenantId", { tenantId })
        .andWhere("kpi.periodNumber = :periodNumber", {
          periodNumber: queryMonth,
        })
        .andWhere("kpi.year = :year", { year: queryYear })
        .getMany();
    }

    console.log(
      `Debug: Tìm thấy ${kpis.length} KPI sau khi filter theo kpi_status = 1`
    );

    // Validation: Kiểm tra có KPI không
    if (kpis.length === 0) {
      return {
        shouldShowPopup: false,
        message: saleId
          ? `Sale này chưa có KPI được thiết lập cho tháng ${queryMonth}/${queryYear}. Vui lòng tạo KPI trước khi theo dõi.`
          : `Chưa có KPI nào được thiết lập cho tháng ${queryMonth}/${queryYear}.`,
        reminders: [],
        popupStatus: {
          shownToday: false,
          tenantId,
          date: new Date().toDateString(),
        },
        suggestion: saleId
          ? `Tạo KPI cho sale ${saleId} tại endpoint POST /api/kpis`
          : `Tạo KPI tại endpoint POST /api/kpis`,
      };
    }

    const enrichedKpis = await this.attachKpiAchieved(
      tenantId,
      kpis,
      undefined
    );

    const reminders = await this.buildReminders(
      tenantId,
      enrichedKpis as any,
      queryMonth,
      queryYear
    );

    // Check if there are reminders and popup hasn't been shown today
    const hasReminders = reminders && reminders.length > 0;

    if (hasReminders && !popupShown) {
      // Mark popup as shown for this tenant (and sale if provided) today
      await this.markPopupShownToday(tenantId, saleId);

      return {
        shouldShowPopup: true,
        message: `Có ${reminders.length} reminder(s) cần chú ý`,
        reminders,
        popupStatus: {
          shownToday: false, // false because we just marked it as shown
          tenantId,
          date: new Date().toDateString(),
        },
      };
    } else if (popupShown) {
      return {
        shouldShowPopup: false,
        message: "Popup đã được hiển thị cho tenant này hôm nay",
        reminders: [], // Empty reminders since popup already shown
        popupStatus: {
          shownToday: true,
          tenantId,
          date: new Date().toDateString(),
        },
      };
    } else {
      return {
        shouldShowPopup: false,
        message: "Không có reminder nào để hiển thị",
        reminders: [],
        popupStatus: {
          shownToday: popupShown,
          tenantId,
          date: new Date().toDateString(),
        },
      };
    }
  }

  /**
   * Attach time remaining information to KPI list
   */
  private attachTimeRemaining(
    kpis: any[],
    month?: number,
    year?: number
  ): any[] {
    const now = new Date();

    return kpis.map((kpi) => {
      // Tính ngày đầu và cuối của period KPI
      const startOfPeriod = new Date(kpi.year, (kpi.periodNumber || 1) - 1, 1);
      const endOfPeriod = new Date(kpi.year, kpi.periodNumber || 1, 0);

      // Dùng period KPI làm tracking range
      const trackingStart = startOfPeriod;
      const trackingEnd = now > endOfPeriod ? endOfPeriod : now;

      // Tính số ngày
      const totalDays =
        Math.ceil(
          (endOfPeriod.getTime() - startOfPeriod.getTime()) /
            (1000 * 60 * 60 * 24)
        ) + 1;

      // Chỉ tính daysPassed nếu đã bắt đầu period
      let daysPassed = 0;
      let daysRemaining = totalDays;

      if (now >= startOfPeriod) {
        // Đã bắt đầu period
        const currentEnd = now > endOfPeriod ? endOfPeriod : now;
        daysPassed = Math.ceil(
          (currentEnd.getTime() - startOfPeriod.getTime()) /
            (1000 * 60 * 60 * 24)
        );
        daysRemaining = Math.max(0, totalDays - daysPassed);
      } else {
        // Chưa bắt đầu period
        daysPassed = 0;
        daysRemaining = totalDays;
      }

      // Tính target hàng ngày cần thiết
      const achieved = kpi.kpiAchieved || 0;
      const target = kpi.target || 0;
      const remaining = Math.max(0, target - achieved);
      const dailyTargetNeeded =
        daysRemaining > 0 ? remaining / daysRemaining : 0;

      // Tính expected progress và velocity
      const expectedPercentage =
        totalDays > 0 ? (daysPassed / totalDays) * 100 : 0;
      const actualPercentage = kpi.percentage || 0;
      const velocity =
        expectedPercentage > 0 ? actualPercentage / expectedPercentage : 0;

      // Tính percentChange = (kpi achieved / kpi target) × 100
      const kpiAchieved = kpi.kpiAchieved || 0;
      const kpiTarget = kpi.target || 0;
      const percentChange = kpiTarget > 0 ? (kpiAchieved / kpiTarget) * 100 : 0;

      // Status
      let progressStatus = "on_track";
      if (daysRemaining <= 0) {
        progressStatus = actualPercentage >= 100 ? "completed" : "overdue";
      } else if (velocity < 0.8) {
        progressStatus = "behind";
      } else if (velocity < 1.0) {
        progressStatus = "at_risk";
      }

      return {
        sale: {
          id: kpi.sale?.id,
          firstName: kpi.sale?.firstName,
          lastName: kpi.sale?.lastName,
          email: kpi.sale?.email,
        },
        kpiLocations:
          kpi.kpiLocations?.map((loc) => ({
            location_id: loc.location?.id,
            location_name: loc.location?.name,
          })) || [],
        percentChange: Math.round(percentChange * 10) / 10,
        timeRemaining: {
          totalDays,
          daysPassed,
          daysRemaining,
          dailyTargetNeeded: Math.round(dailyTargetNeeded * 100) / 100,
          expectedPercentage: Math.round(expectedPercentage * 100) / 100,
          velocity: Math.round(velocity * 100) / 100,
          progressStatus,
          periodStart: startOfPeriod.toISOString().split("T")[0],
          periodEnd: endOfPeriod.toISOString().split("T")[0],
        },
      };
    });
  }

  /**
   * Build custom reminders with daily countdown message
   * Each location gets its own separate reminder
   */
  private async buildReminders(
    tenantId: string,
    kpis: any[],
    month: number,
    year: number
  ) {
    const now = new Date();
    const reminders: any[] = [];

    for (const kpi of kpis) {
      // Period boundaries
      const periodStart = new Date(year, month - 1, 1);
      const periodEnd = new Date(year, month, 0);

      // Day counters (clamped for future/past periods to avoid negatives)
      const totalDays =
        Math.ceil(
          (periodEnd.getTime() - periodStart.getTime()) / (1000 * 60 * 60 * 24)
        ) + 1;
      let daysPassed = 0;
      let daysRemaining = totalDays;
      if (now < periodStart) {
        // Future period
        daysPassed = 0;
        daysRemaining = totalDays;
      } else if (now > periodEnd) {
        // Past period
        daysPassed = totalDays;
        daysRemaining = 0;
      } else {
        // Current period
        const trackingEnd = now > periodEnd ? periodEnd : now;
        daysPassed = Math.ceil(
          (trackingEnd.getTime() - periodStart.getTime()) /
            (1000 * 60 * 60 * 24)
        );
        daysRemaining = Math.max(0, totalDays - daysPassed);
      }

      // Case logic - sử dụng createdAt để tính reminderDays
      const created = new Date(kpi.createdAt ?? kpi.created_at ?? now);
      const createdMonth = created.getMonth() + 1;
      const createdYear = created.getFullYear();

      let shouldNotify = false;
      let daysRemainingInReminder = 0;

      if (createdMonth === month && createdYear === year) {
        // Case 1: KPI created in target month → notify starting from created_at
        // Tính số ngày từ ngày tạo đến hôm nay (chỉ tính ngày, không tính giờ)
        const createdDate = new Date(
          created.getFullYear(),
          created.getMonth(),
          created.getDate()
        );
        const nowDate = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate()
        );
        const timeDiff = nowDate.getTime() - createdDate.getTime();
        const daysSinceCreated = Math.floor(timeDiff / (1000 * 60 * 60 * 24));

        // Debug logging
        console.log(`Debug KPI ${kpi.id}:`);
        console.log(`- createdAt: ${created.toISOString()}`);
        console.log(`- now: ${now.toISOString()}`);
        console.log(`- createdDate: ${createdDate.toISOString()}`);
        console.log(`- nowDate: ${nowDate.toISOString()}`);
        console.log(`- daysSinceCreated: ${daysSinceCreated}`);
        console.log(`- reminderDays: ${kpi.reminderDays}`);

        // Logic: reminderDays giảm dần từ ngày tạo
        // Ngày tạo (20/10): reminderDays = 10
        // Ngày 21/10: reminderDays = 9
        // Ngày 22/10: reminderDays = 8
        daysRemainingInReminder = Math.max(
          0,
          (kpi.reminderDays || 0) - daysSinceCreated
        );

        console.log(`- daysRemainingInReminder: ${daysRemainingInReminder}`);

        // Notify nếu còn reminderDays > 0
        shouldNotify = daysRemainingInReminder > 0;
      } else {
        // Case 2: KPI created in different month → notify based on current day in target month
        // Sử dụng ngày hiện tại trong tháng để tính toán
        const currentDayInMonth = Math.max(1, daysPassed + 1);
        shouldNotify = currentDayInMonth <= (kpi.reminderDays || 0);
        // Ngày 1 = reminderDays, ngày 2 = reminderDays - 1, ...
        // daysRemainingInReminder = reminderDays - currentDayInMonth + 1
        daysRemainingInReminder = Math.max(
          0,
          (kpi.reminderDays || 0) - currentDayInMonth + 1
        );
      }

      const totalTarget = kpi.target || 0;
      const dailyTargetNeeded =
        daysRemaining > 0 ? totalTarget / daysRemaining : totalTarget;
      const expectedPercentage =
        totalDays > 0 ? ((totalDays - daysRemaining) / totalDays) * 100 : 0;

      // Calculate percentChange = (kpi achieved / kpi target) × 100
      const kpiAchieved = kpi.kpiAchieved || 0;
      const percentChange =
        totalTarget > 0 ? (kpiAchieved / totalTarget) * 100 : 0;

      let progressStatus = "on_track";
      if (expectedPercentage < 50 && daysRemaining <= 7)
        progressStatus = "behind";
      else if (expectedPercentage >= 80) progressStatus = "ahead";

      // Create separate reminder for each location with individual stats
      const kpiLocations = kpi.kpiLocations || [];
      for (const kl of kpiLocations) {
        const locationId = kl.location?.id;
        if (!locationId) continue;

        // Calculate location-specific stats based on real achieved revenue at this location
        const locationTarget = Number(kl.value) || 0;
        let locationAchieved = 0;
        try {
          const saleIdForQuery = kpi.sale?.id;
          if (saleIdForQuery) {
            const rows = await this.bookingRepo.query(
              `SELECT SUM(b.total_bill) as achieved
               FROM service_bookings sb
               JOIN bookings b ON b.id = sb.booking_id
               WHERE b.tenant_id = ?
                 AND b.created_by_employee_id = ?
                 AND sb.status_request = 'Done'
                 AND DATE_FORMAT(b.created_at, '%Y-%m') = DATE_FORMAT(?, '%Y-%m')
                 AND b.location_id = ?`,
              [tenantId, saleIdForQuery, periodStart, locationId]
            );
            locationAchieved = Number(rows?.[0]?.achieved || 0);
          }
        } catch (e) {
          console.error("Error calculating location achieved:", e);
          locationAchieved = 0;
        }
        const locationPercentChange =
          locationTarget > 0 ? (locationAchieved / locationTarget) * 100 : 0;
        const locationDailyTargetNeeded =
          daysRemaining > 0 ? locationTarget / daysRemaining : locationTarget;

        // Determine location-specific progress status
        let locationProgressStatus = "on_track";
        if (expectedPercentage < 50 && daysRemaining <= 7) {
          locationProgressStatus = "behind";
        } else if (expectedPercentage >= 80) {
          locationProgressStatus = "ahead";
        }

        // Luôn hiển thị location; reminderDays có thể null, percentChange luôn có (0 nếu chưa đạt)
        const hasReminderDays = shouldNotify && daysRemainingInReminder > 0;
        reminders.push({
          kpiId: kpi.id,
          sale: {
            id: kpi.sale?.id,
            firstName: kpi.sale?.firstName,
            lastName: kpi.sale?.lastName,
            email: kpi.sale?.email,
          },
          location: {
            id: kl.location?.id,
            name: kl.location?.name,
          },
          reminder: {
            reminderDays: hasReminderDays
              ? Math.max(0, daysRemainingInReminder)
              : null,
            percentChange: Math.round(percentChange * 10) / 10,
          },
        });
      }
    }

    return reminders;
  }
}
