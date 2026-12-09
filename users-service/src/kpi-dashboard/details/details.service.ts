import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Between, In, Repository } from "typeorm";
const XLSX = require('xlsx');
import { ComparisonResult, ComparisonUtil } from "../utils/comparison.util";

import { ServiceBooking } from "../enities/service-booking.entity";
import { Booking } from "../enities/booking.entity";
import { EmployeeProfile } from "../../sales-management/entities/employee-profile.entity";
import { EmployeeKpi } from "../enities/employee-kpi.entity";
import { KpisdbBookingEntity } from "../enities/kpisdb_booking";
import { KpisdbDepositEntity } from "../enities/kpisdb_deposit";
import { KpisdbBookingStatusEntity } from "../enities/kpisdb_booking_status";
import { PaymentHistoryServiceBooking } from "../enities/payment-history-service-booking.entity";
import { Location } from "../../sales-management/entities/location.entity";
import { Admin } from "../enities/admin.entity";

@Injectable()
export class DetailsService {
  // NFR01: Utility function to validate pagination limits (10, 25, 50)
  private validatePaginationLimit(limit: number): number {
    const validLimits = [10, 25, 50];
    return validLimits.includes(limit) ? limit : 10; // Default to 10 if invalid
  }

  constructor(
    @InjectRepository(KpisdbBookingEntity, "komo_booking_product")
    private readonly bookingSummaryRepo: Repository<KpisdbBookingEntity>,
    @InjectRepository(KpisdbDepositEntity, "komo_booking_product")
    private readonly depositSummaryRepo: Repository<KpisdbDepositEntity>,
    @InjectRepository(KpisdbBookingStatusEntity, "komo_booking_product")
    private readonly bookingstatusRepo: Repository<KpisdbBookingStatusEntity>,
    @InjectRepository(ServiceBooking, "komo_booking_product")
    private readonly serviceBookingRepo: Repository<ServiceBooking>,
    @InjectRepository(Booking, "komo_booking_product")
    private readonly bookingRepo: Repository<Booking>,
    @InjectRepository(EmployeeProfile)
    private readonly employeeRepo: Repository<EmployeeProfile>,
    @InjectRepository(EmployeeKpi, "komo_booking_product")
    private readonly employeeKpiRepo: Repository<EmployeeKpi>,
    @InjectRepository(PaymentHistoryServiceBooking, "komo_booking_product")
    private readonly paymentHistoryRepo: Repository<PaymentHistoryServiceBooking>,
    @InjectRepository(Location)
    private readonly locationRepo: Repository<Location>,
    @InjectRepository(Admin)
    private readonly adminRepo: Repository<Admin>

  ) {}

  private normalizeDateRange(from: string, to: string): { fromDate: Date; toDate: Date } {
    const fromDate = new Date(from);
    const toDate = new Date(to);
    
    // Luôn set toDate về cuối ngày để bao gồm cả ngày cuối
    if (!Number.isNaN(toDate.getTime())) {
      toDate.setHours(23, 59, 59, 999);
    }
    
    return { fromDate, toDate };
  }

  private async getSaleName(
    saleId: string,
    tenantId: string
  ): Promise<string | null> {
    try {
      const employee = await this.employeeRepo.findOne({
        where: { id: saleId, tenantId },
        select: ['id', 'firstName', 'lastName'],
        relations: ['role']
      });
      
      if (employee && employee.role && employee.role.name === "sale") {
        const firstName = employee.firstName?.trim() || '';
        const lastName = employee.lastName?.trim() || '';
        if (firstName || lastName) {
          return `${firstName} ${lastName}`.trim();
        } else {
          // Nếu không có name trong employee_profiles, thử tìm trong bảng admin
          try {
            const admin = await this.adminRepo.findOne({
              where: { 
                tenantId: tenantId,
                deletedAt: null
              },
              select: ['id', 'name']
            });
            if (admin && admin.name) {
              return admin.name;
            }
          } catch (adminError) {
            console.error('Error querying admin:', adminError);
          }
        }
      }
      return `Sale ${saleId.substring(0, 8)}`;
    } catch (error) {
      console.error("Error getting sale name:", error);
      return `Sale ${saleId.substring(0, 8)}`;
    }
  }

  private async getServiceName(serviceId: string): Promise<string | null> {
    try {
      // Query trực tiếp bảng services để lấy tên service
      const result = await this.serviceBookingRepo.query(
        "SELECT name FROM services WHERE id = ? AND deleted_at IS NULL LIMIT 1",
        [serviceId]
      );

      if (result && result.length > 0) {
        return result[0].name || `Service ${serviceId.substring(0, 8)}`;
      }
      return `Service ${serviceId.substring(0, 8)}`;
    } catch (error) {
      console.error("Error getting service name:", error);
      return `Service ${serviceId.substring(0, 8)}`;
    }
  }

  private async getServiceNames(
    serviceIds: string[]
  ): Promise<Map<string, string>> {
    const serviceMap = new Map<string, string>();

    if (serviceIds.length === 0) return serviceMap;

    try {
      // Query tất cả services cùng lúc để tối ưu hiệu suất
      const placeholders = serviceIds.map(() => "?").join(",");
      const result = await this.serviceBookingRepo.query(
        `SELECT id, name FROM services WHERE id IN (${placeholders}) AND deleted_at IS NULL`,
        serviceIds
      );

      for (const service of result) {
        serviceMap.set(
          service.id,
          service.name || `Service ${service.id.substring(0, 8)}`
        );
      }

      // Thêm fallback cho các service không tìm thấy
      for (const serviceId of serviceIds) {
        if (!serviceMap.has(serviceId)) {
          serviceMap.set(serviceId, `Service ${serviceId.substring(0, 8)}`);
        }
      }
    } catch (error) {
      console.error("Error getting service names:", error);
      // Fallback cho tất cả service IDs
      for (const serviceId of serviceIds) {
        serviceMap.set(serviceId, `Service ${serviceId.substring(0, 8)}`);
      }
    }

    return serviceMap;
  }

  private async getEmployeeNames(employeeIds: string[], tenantId: string): Promise<Map<string, string>> {
    const employeeMap = new Map<string, string>();
    
    if (employeeIds.length === 0) return employeeMap;
    
    try {
      // Query tất cả employees cùng lúc để tối ưu hiệu suất, chỉ lấy role sale
      const employees = await this.employeeRepo.find({
        where: { 
          id: In(employeeIds), 
          tenantId
        },
        select: ['id', 'firstName', 'lastName'],
        relations: ['role']
      });
      
      for (const emp of employees) {
        // Chỉ hiển thị những employee có role "sale"
        if (emp.role && emp.role.name === "sale") {
          const firstName = emp.firstName?.trim() || '';
          const lastName = emp.lastName?.trim() || '';
          if (firstName || lastName) {
            employeeMap.set(emp.id, `${firstName} ${lastName}`.trim());
          } else {
            // Nếu không có name trong employee_profiles, thử tìm trong bảng admin
            try {
              const admin = await this.adminRepo.findOne({
                where: { 
                  tenantId: tenantId,
                  deletedAt: null
                },
                select: ['id', 'name']
              });
              if (admin && admin.name) {
                employeeMap.set(emp.id, admin.name);
              } else {
                employeeMap.set(emp.id, `Sale ${emp.id.substring(0, 8)}`);
              }
            } catch (adminError) {
              console.error('Error querying admin:', adminError);
              employeeMap.set(emp.id, `Sale ${emp.id.substring(0, 8)}`);
            }
          }
        }
        // Bỏ qua những employee không phải role sale
      }
      
      // Final fallback cho các employee không tìm thấy
      for (const employeeId of employeeIds) {
        if (!employeeMap.has(employeeId)) {
          employeeMap.set(employeeId, `Sale ${employeeId.substring(0, 8)}`);
        }
      }
    } catch (error) {
      console.error('Error getting employee names:', error);
      // Fallback cho tất cả employee IDs
      for (const employeeId of employeeIds) {
        employeeMap.set(employeeId, `Sale ${employeeId.substring(0, 8)}`);
      }
    }
    
    return employeeMap;
  }

  private async getSaleEmployeeIds(employeeIds: string[], tenantId: string): Promise<string[]> {
    if (employeeIds.length === 0) return [];
    
    try {
      const employees = await this.employeeRepo.find({
        where: { 
          id: In(employeeIds), 
          tenantId
        },
        select: ['id'],
        relations: ['role']
      });
      
      // Chỉ trả về những employee có role sale
      return employees
        .filter(emp => emp.role && emp.role.name === "sale")
        .map(emp => emp.id);
    } catch (error) {
      console.error('Error getting sale employee IDs:', error);
      return [];
    }
  }

  async getRevenueByStaff(
    tenantId: string,
    from: string,
    to: string,
    limit = 10,
    page = 1,
    saleId?: string
  ) {
    // NFR01: Validate per_page values (10, 25, 50)
    limit = this.validatePaginationLimit(limit);
    const { fromDate, toDate } = this.normalizeDateRange(from, to);
    const [services, bookings] = await Promise.all([
      this.serviceBookingRepo.find({
        where: { tenantId, createdAt: Between(fromDate, toDate) },
      }),
      this.bookingRepo.find({
        where: { tenantId, createdAt: Between(fromDate, toDate) },
      }),
    ]);

    // Chỉ trả về rỗng khi cả services và bookings đều không có trong khoảng thời gian
    if (services.length === 0 && bookings.length === 0) {
      return {
        tenantId,
        from,
        to,
        data: [],
        saleName: saleId ? await this.getSaleName(saleId, tenantId) : null,
      };
    }

    // Lấy tất cả created_by_employee_id từ bookings để join với employee_profiles
    const allStaffIds = [
      ...new Set([
        ...services.map((s) => s.createdByEmployeeId).filter(Boolean),
        ...bookings.map((b) => b.createdByEmployeeId).filter(Boolean),
      ] as string[]),
    ];


    // Chỉ lấy những employee có role sale
    const saleEmployeeIds = await this.getSaleEmployeeIds(allStaffIds, tenantId);

    // Lấy tên nhân viên từ employee_profiles (chỉ những employee có role sale)
    const employeeNames = await this.getEmployeeNames(saleEmployeeIds, tenantId);
    const nameOf = (id: string) => employeeNames.get(id) || `Sale ${id.substring(0, 8)}`;


    // BR07: Revenue by Staff - Total Revenue là tổng doanh thu thực nhận
    // Tính từ total_bill theo treatment_date với status_request = 'Done'
    const revenueMap = new Map<string, number>();
    const depositMap = new Map<string, number>();

    // Deposit = deposit_amount từ bookings (chỉ cho role sale)
    // Lấy danh sách booking IDs đã có revenue để tránh double counting
    const revenueBookingIds = new Set<string>();
    
    // Tính deposit CHỈ cho role sale
    for (const b of bookings) {
      const id = b.createdByEmployeeId;
      if (!id || !saleEmployeeIds.includes(id)) continue; // Chỉ tính cho role sale

      const prevDeposit = depositMap.get(id) || 0;
      const deposit = Number(b.depositAmount || 0);
      if (deposit > 0) {
        depositMap.set(id, prevDeposit + deposit);
      }
    }

    // Revenue = SUM(total_bill) theo from_time với status_request = 'Done'
    try {
      console.log('=== DEBUG REVENUE CALCULATION ===');
      console.log('Sale employee IDs:', saleEmployeeIds);
      console.log('Date range:', fromDate, 'to', toDate);
      
      // Debug: Kiểm tra data trước khi filter
      let debugRows = [];
      if (saleEmployeeIds.length > 0) {
        debugRows = await this.serviceBookingRepo.query(
        `SELECT 
           b.created_by_employee_id as employee_id,
           b.total_bill,
           sb.status_request,
           sb.from_time,
           sb.to_time,
           DATE(sb.from_time) as from_date,
           TIME(sb.from_time) as from_time_only
         FROM service_bookings sb
         JOIN bookings b ON b.id = sb.booking_id
         WHERE b.tenant_id = ?
             AND b.created_by_employee_id IN (${saleEmployeeIds.map(() => '?').join(',')})
         LIMIT 10`,
          [tenantId, ...saleEmployeeIds]
      );
      }
      
      console.log('Debug service_bookings data:', debugRows);
      
      // Query với status_request = 'Done' và from_time filter - CHỈ cho role sale
      let revenueRows = [];
      if (saleEmployeeIds.length > 0) {
        revenueRows = await this.serviceBookingRepo.query(
          `SELECT 
             b.created_by_employee_id as employee_id,
             SUM(b.total_bill) as total_revenue
           FROM service_bookings sb
           JOIN bookings b ON b.id = sb.booking_id
           WHERE b.tenant_id = ?
             AND sb.status_request = 'Done'
             AND sb.from_time BETWEEN ? AND ?
             AND b.created_by_employee_id IN (${saleEmployeeIds.map(() => '?').join(',')})
           GROUP BY b.created_by_employee_id`,
          [tenantId, fromDate, toDate, ...saleEmployeeIds]
        );
      }

      console.log('Revenue calculation result:', revenueRows);

      // Revenue = tổng total_bill từ bookings đã hoàn thành
      for (const row of revenueRows) {
        const id = row.employee_id;
        if (!id) continue;

        const totalRevenue = Number(row.total_revenue || 0);
        console.log(`Revenue for ${id}: ${totalRevenue}`);
        if (totalRevenue > 0) {
          revenueMap.set(id, totalRevenue);
        }
      }

      // Lấy danh sách booking IDs đã có revenue để tránh double counting
      let revenueBookingRows = [];
      revenueBookingRows = await this.serviceBookingRepo.query(
        `SELECT DISTINCT b.id as booking_id
         FROM service_bookings sb
         JOIN bookings b ON b.id = sb.booking_id
         WHERE b.tenant_id = ?
           AND sb.status_request = 'Done'
           AND sb.from_time BETWEEN ? AND ?`,
        [tenantId, fromDate, toDate]
      );

      revenueBookingRows.forEach((row: any) => {
        revenueBookingIds.add(row.booking_id);
      });

      console.log('Revenue booking IDs (to exclude from deposit):', Array.from(revenueBookingIds));
    } catch (error) {
      console.error('Error calculating revenue:', error);
    }

    // Loại trừ deposit của các booking đã có revenue để tránh double counting
    if (revenueBookingIds.size > 0) {
      console.log('=== ADJUSTING DEPOSIT TO AVOID DOUBLE COUNTING ===');
      
      // Lấy deposit của các booking đã có revenue để trừ đi
      let revenueDepositRows = [];
      if (revenueBookingIds.size > 0) {
        revenueDepositRows = await this.serviceBookingRepo.query(
          `SELECT 
             b.created_by_employee_id as employee_id,
             SUM(b.deposit_amount) as total_deposit
           FROM bookings b
           WHERE b.tenant_id = ?
             AND b.id IN (${Array.from(revenueBookingIds).map(() => '?').join(',')})
           GROUP BY b.created_by_employee_id`,
          [tenantId, ...Array.from(revenueBookingIds)]
        );
      }

      console.log('Deposit to subtract from revenue bookings:', revenueDepositRows);

      // Trừ deposit của các booking đã có revenue
      for (const row of revenueDepositRows) {
        const id = row.employee_id;
        if (!id) continue;

        const depositToSubtract = Number(row.total_deposit || 0);
        const currentDeposit = depositMap.get(id) || 0;
        const newDeposit = Math.max(0, currentDeposit - depositToSubtract);

        console.log(`Adjusting deposit for ${id}: ${currentDeposit} - ${depositToSubtract} = ${newDeposit}`);
        depositMap.set(id, newDeposit);
      }
    }

    const all = Array.from(
      new Set([...revenueMap.keys(), ...depositMap.keys()])
    )
      .filter(id => saleEmployeeIds.includes(id)) // CHỈ lấy role sale
      .map((id) => ({
        saleId: id,
        saleName: nameOf(id),
        totalRevenue: Number((revenueMap.get(id) || 0).toFixed(2)),
        deposit: Number((depositMap.get(id) || 0).toFixed(2)),
      }))
      .sort((a, b) => b.totalRevenue - a.totalRevenue);

    const total = all.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const currentPage = Math.min(Math.max(1, page), totalPages);
    const offset = (currentPage - 1) * limit;
    const data = all.slice(offset, offset + limit);

    return {
      tenantId,
      from,
      to,
      page: currentPage,
      limit,
      total,
      totalPages,
      data,
      saleName: saleId ? await this.getSaleName(saleId, tenantId) : null,
    };
  }

  async getRevenueByStaffWithCustomComparison(
    tenantId: string,
    { from, to, saleId }: { from: string; to: string; saleId?: string }
  ): Promise<ComparisonResult<any>> {
    const wrapper = (tenant: string, fromS: string, toS: string) =>
      this.getRevenueByStaff(tenant, fromS, toS, 5, 1, saleId);

    return ComparisonUtil.compareMetric(
      wrapper,
      tenantId,
      (response) =>
        (response.data || []).reduce(
          (acc: number, r: any) => acc + Number(r.totalRevenue || 0),
          0
        ),
      { from, to }
    );
  }

  async getStaffPerformance(
    tenantId: string,
    from: string,
    to: string,
    limit = 10,
    page = 1,
    saleId?: string
  ) {
    // NFR01: Validate per_page values (10, 25, 50)
    limit = this.validatePaginationLimit(limit);
    const { fromDate, toDate } = this.normalizeDateRange(from, to);
    const fromDateStr = fromDate.toISOString().slice(0, 10);

    // Query giống Location performance nhưng group theo saleId
    // 1) Booking value theo bookings, loại booking có service bị Rejected
    const bookingValueRows = await this.bookingRepo
      .createQueryBuilder("b")
      .select("b.created_by_employee_id", "saleId")
      .addSelect(
        `SUM(CASE WHEN EXISTS (
            SELECT 1 FROM service_bookings sbx
            WHERE sbx.booking_id = b.id AND sbx.status_request = 'Rejected'
          ) THEN 0 ELSE b.total_bill END)`,
        "bookingValue"
      )
      .where("b.tenant_id = :tenantId", { tenantId })
      .andWhere("DATE(b.created_at) >= :from", { from: fromDateStr })
      .groupBy("b.created_by_employee_id")
      .getRawMany();

    const bookingValueBySale = new Map<string, number>();
    bookingValueRows.forEach((r: any) => bookingValueBySale.set(r.saleId, Number(r.bookingValue || 0)));

    // 2) Bookings = đếm service_bookings
    const bookingsRows = await this.serviceBookingRepo
      .createQueryBuilder("sb")
      .innerJoin(Booking, "b", "b.id = sb.booking_id")
      .select("b.created_by_employee_id", "saleId")
      .addSelect("COUNT(sb.id)", "bookings")
      .where("b.tenant_id = :tenantId", { tenantId })
      .andWhere("DATE(b.created_at) >= :from", { from: fromDateStr })
      .groupBy("b.created_by_employee_id")
      .getRawMany();

    const bookingsBySale = new Map<string, number>();
    bookingsRows.forEach((r: any) => bookingsBySale.set(r.saleId, Number(r.bookings || 0)));

    // 3) Merge
    const allSaleIds = Array.from(new Set([...bookingValueBySale.keys(), ...bookingsBySale.keys()]));
    let rows = allSaleIds.map((id) => ({
      saleId: id,
      bookingValue: bookingValueBySale.get(id) || 0,
      bookings: bookingsBySale.get(id) || 0,
    }));

    // Chỉ lấy những employee có role "sale"
    const saleOnlyIds = await this.getSaleEmployeeIds(allSaleIds, tenantId);
    rows = rows.filter((r) => saleOnlyIds.includes(r.saleId));

    // Lấy tên nhân viên
    const saleIds = rows.map((r: any) => r.saleId).filter(Boolean);
    const employeeNames = await this.getEmployeeNames(saleIds, tenantId);
    const nameOf = (id: string) => employeeNames.get(id) || `Sale ${id.substring(0, 8)}`;

    let all = rows.map((r: any) => ({
      saleId: r.saleId,
      saleName: nameOf(r.saleId),
      bookingValue: Number(r.bookingValue || 0),
      bookings: Number(r.bookings || 0),
      refund: 0,
      aov: Number(r.bookings ? (Number(r.bookingValue || 0) / Number(r.bookings)).toFixed(2) : 0),
    }));

    const total = all.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const currentPage = Math.min(Math.max(1, page), totalPages);
    const offset = (currentPage - 1) * limit;
    const data = all.slice(offset, offset + limit);

    return {
      tenantId,
      from,
      to,
      page: currentPage,
      limit,
      total,
      totalPages,
      data,
      saleName: saleId ? await this.getSaleName(saleId, tenantId) : null,
    };
  }

  async getStaffPerformanceWithCustomComparison(
    tenantId: string,
    { from, to, saleId }: { from: string; to: string; saleId?: string }
  ): Promise<ComparisonResult<any>> {
    const wrapper = (tenant: string, fromS: string, toS: string) =>
      this.getStaffPerformance(tenant, fromS, toS, 5, 1, saleId);

    return ComparisonUtil.compareMetric(
      wrapper,
      tenantId,
      (response) =>
        (response.data || []).reduce(
          (acc: number, r: any) => acc + Number(r.bookingValue || 0),
          0
        ),
      { from, to }
    );
  }

  async getLocationPerformance(
    tenantId: string,
    from: string,
    to: string,
    limit = 10,
    page = 1
  ) {
    // NFR01: Validate per_page values (10, 25, 50)
    limit = this.validatePaginationLimit(limit);
    // BR059: Location Performance - Total Booking Value là tổng giá trị KPI đạt được bởi toàn bộ nhân viên tại địa điểm
    // BR059: Bookings là tổng số lượt đặt lịch được thực hiện bởi các nhân viên tại địa điểm
    const { fromDate, toDate } = this.normalizeDateRange(from, to);
    // So sánh theo ngày thuần để tránh lệch múi giờ khi driver bind Date
    const fromDateStr = fromDate.toISOString().slice(0, 10);
    const toDateStr = toDate.toISOString().slice(0, 10);

    // 1) Booking value theo bookings, loại booking có bất kỳ service bị Rejected
    const bookingValueRows = await this.bookingRepo
      .createQueryBuilder("b")
      .select("b.location_id", "locationId")
      .addSelect(
        `SUM(CASE WHEN EXISTS (
            SELECT 1 FROM service_bookings sbx
            WHERE sbx.booking_id = b.id AND sbx.status_request = 'Rejected'
          ) THEN 0 ELSE b.total_bill END)`,
        "bookingValue"
      )
      .where("b.tenant_id = :tenantId", { tenantId })
      .andWhere("DATE(b.created_at) BETWEEN :from AND :to", { from: fromDateStr, to: toDateStr })
      .groupBy("b.location_id")
      .getRawMany();

    const bookingValueMap = new Map<string, number>();
    bookingValueRows.forEach((r: any) => bookingValueMap.set(r.locationId, Number(r.bookingValue || 0)));

    // 2) Bookings = đếm service_bookings
    const bookingsRows = await this.serviceBookingRepo
      .createQueryBuilder("sb")
      .innerJoin(Booking, "b", "b.id = sb.booking_id")
      .select("b.location_id", "locationId")
      .addSelect("COUNT(sb.id)", "bookings")
      .where("b.tenant_id = :tenantId", { tenantId })
      .andWhere("DATE(b.created_at) BETWEEN :from AND :to", { from: fromDateStr, to: toDateStr })
      .groupBy("b.location_id")
      .getRawMany();

    const bookingsMap = new Map<string, number>();
    bookingsRows.forEach((r: any) => bookingsMap.set(r.locationId, Number(r.bookings || 0)));

    // 3) Merge
    const allLocIds = Array.from(new Set([...bookingValueMap.keys(), ...bookingsMap.keys()]));
    const rows = allLocIds.map((id) => ({
      locationId: id,
      bookingValue: bookingValueMap.get(id) || 0,
      bookings: bookingsMap.get(id) || 0,
    }));

    // Get location names from the main database
    const locationIds = rows.map((r) => r.locationId).filter((id) => id);
    let locationMap = new Map();

    if (locationIds.length > 0) {
      const locations = await this.locationRepo.find({
        where: { id: In(locationIds) },
      });
      locationMap = new Map(locations.map((loc) => [loc.id, loc.name]));
    }

    let all = rows.map((r) => ({
      locationId: r.locationId,
      locationName: locationMap.get(r.locationId) || "Unknown",
      totalBookingValue: Number(r.bookingValue || 0),
      bookings: Number(r.bookings || 0),
      // BR059: AOV = Total Booking Value / Bookings
      aov: Number(
        r.bookings
          ? (Number(r.bookingValue || 0) / Number(r.bookings)).toFixed(2)
          : 0
      ),
    }));

    const total = all.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const currentPage = Math.min(Math.max(1, page), totalPages);
    const offset = (currentPage - 1) * limit;
    const data = all.slice(offset, offset + limit);

    return {
      tenantId,
      from,
      to,
      page: currentPage,
      limit,
      total,
      totalPages,
      data,
    };
  }

  async getLocationPerformanceWithCustomComparison(
    tenantId: string,
    { from, to, saleId }: { from: string; to: string; saleId?: string }
  ): Promise<ComparisonResult<any>> {
    const wrapper = (tenant: string, fromS: string, toS: string) =>
      this.getLocationPerformance(tenant, fromS, toS, 5, 1);

    return ComparisonUtil.compareMetric(
      wrapper,
      tenantId,
      (response) =>
        (response.data || []).reduce(
          (acc: number, r: any) => acc + Number(r.totalBookingValue || 0),
          0
        ),
      { from, to }
    );
  }

  async getTopTrendingServices(
    tenantId: string,
    from: string,
    to: string,
    limit = 10,
    page = 1,
    saleId?: string
  ) {
    // NFR01: Validate per_page values (10, 25, 50)
    limit = this.validatePaginationLimit(limit);
    const { fromDate, toDate } = this.normalizeDateRange(from, to);
    const dayMs = 24 * 3600 * 1000;
    const days = Math.max(
      1,
      Math.ceil((toDate.getTime() - fromDate.getTime()) / dayMs) + 1
    );
    
    // Xác định khoảng thời gian so sánh
    let prevTo: Date;
    let prevFrom: Date;
    
    if (days === 1) {
      // So sánh 1 ngày với 1 ngày trước đó (ví dụ: 14/10 vs 13/10)
      prevTo = new Date(fromDate.getTime() - 1 * dayMs);
      prevFrom = new Date(prevTo.getTime());
    } else {
      // So sánh khoảng thời gian với khoảng thời gian trước đó (ví dụ: 13-14/10 vs 11-12/10)
      prevTo = new Date(fromDate.getTime() - 1 * dayMs);
      prevFrom = new Date(prevTo.getTime() - (days - 1) * dayMs);
    }

    // Debug log
    console.log('=== DEBUG TOP TRENDING SERVICES ===');
    console.log('Input params:', { tenantId, from, to, saleId });
    console.log('Date range:', { fromDate, toDate });

    // TopTrendingServices: Không cần xét role, chỉ filter theo saleId nếu có
    console.log('TopTrendingServices - SaleId:', saleId);

    // current
    const currentQb = this.serviceBookingRepo
      .createQueryBuilder("sb")
      .leftJoin("services", "s", "s.id = sb.service_id") // 👈 join bảng services
      .leftJoin(Booking, "b", "b.id = sb.booking_id")
      .select("sb.service_id", "serviceId")
      .addSelect("s.name", "serviceName") // 👈 lấy tên service
      .addSelect("COUNT(sb.id)", "count")
      .where("sb.tenant_id = :tenantId", { tenantId })
      .andWhere("sb.created_at BETWEEN :from AND :to", { from: fromDate, to: toDate });

    if (saleId) {
      // Filter theo saleId cụ thể, bao gồm cả null (admin/system bookings)
      currentQb.andWhere("(b.created_by_employee_id = :saleId OR b.created_by_employee_id IS NULL)", { saleId });
      console.log('Filtering by saleId (including null):', saleId);
    } else {
      console.log('No saleId provided - querying all bookings');
      // Query tất cả bookings (không filter theo employee)
    }

    const current = await currentQb
      .groupBy("sb.service_id")
      .addGroupBy("s.name")
      .getRawMany();

    console.log('Current query result:', current.length, 'records');
    console.log('Current data:', current);

    // previous
    const previousQb = this.serviceBookingRepo
      .createQueryBuilder("sb")
      .leftJoin(Booking, "b", "b.id = sb.booking_id")
      .select("sb.service_id", "serviceId")
      .addSelect("COUNT(sb.id)", "count")
      .where("sb.tenant_id = :tenantId", { tenantId })
      .andWhere("sb.created_at BETWEEN :from AND :to", {
        from: prevFrom,
        to: prevTo,
      });

    if (saleId) {
      // Filter theo saleId cụ thể, bao gồm cả null (admin/system bookings)
      previousQb.andWhere("(b.created_by_employee_id = :saleId OR b.created_by_employee_id IS NULL)", { saleId });
    }
    // Nếu không có saleId, không filter previous query

    const previous = await previousQb.groupBy("sb.service_id").getRawMany();

    const prevMap = new Map(
      previous.map((p) => [p.serviceId, Number(p.count || 0)])
    );

    // Không cần fallback logic vì đã không xét role

    let all = current
      .map((c) => {
        const currentCount = Number(c.count || 0);
        const previousCount = prevMap.get(c.serviceId) || 0;
        // Percent change: compare to previous period
        // - If both 0 => 0%
        // - If previous 0 and current > 0 => 100%
        // - Else: ((current - previous) / previous) * 100
        const percentChange = previousCount === 0
          ? (currentCount > 0 ? 100 : 0)
          : Number((((currentCount - previousCount) / previousCount) * 100).toFixed(2));
        return {
          serviceId: c.serviceId,
          serviceName:
            c.serviceName || `Service ${c.serviceId.substring(0, 8)}`,
          locationId: null,
          percentChange,
          currentCount,
          previousCount,
        };
      })
      .sort((a, b) => b.currentCount - a.currentCount);

    console.log('Final result before pagination:', all.length, 'services');

    const total = all.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const currentPage = Math.min(Math.max(1, page), totalPages);
    const offset = (currentPage - 1) * limit;
    const data = all.slice(offset, offset + limit);

    return {
      tenantId,
      from,
      to,
      page: currentPage,
      limit,
      total,
      totalPages,
      data,
      saleName: saleId ? await this.getSaleName(saleId, tenantId) : null,
    };
  }

  async getTopTrendingServicesWithCustomComparison(
    tenantId: string,
    { from, to, saleId }: { from: string; to: string; saleId?: string }
  ): Promise<ComparisonResult<any>> {
    const wrapper = (tenant: string, fromS: string, toS: string) =>
      this.getTopTrendingServices(tenant, fromS, toS, 5, 1, saleId);

    return ComparisonUtil.compareMetric(
      wrapper,
      tenantId,
      (response) =>
        (response.data || []).reduce(
          (acc: number, r: any) => acc + Number(r.currentCount || 0),
          0
        ),
      { from, to }
    );
  }

  async getAllDetailsWithCustomComparison(
    tenantId: string,
    { from, to, saleId }: { from: string; to: string; saleId?: string },
    limit = 10,
    page = 1
  ) {
    // NFR01: Validate per_page values (10, 25, 50)
    limit = this.validatePaginationLimit(limit);
    const [
      revenueByStaff,
      staffPerformance,
      locationPerformance,
      topTrendingServices,
    ] = await Promise.all([
      this.getRevenueByStaffWithCustomComparison(tenantId, {
        from,
        to,
        saleId,
      }),
      this.getStaffPerformanceWithCustomComparison(tenantId, {
        from,
        to,
        saleId,
      }),
      this.getLocationPerformanceWithCustomComparison(tenantId, {
        from,
        to,
        saleId,
      }),
      this.getTopTrendingServicesWithCustomComparison(tenantId, {
        from,
        to,
        saleId,
      }),
    ]);

    return {
      revenueByStaff,
      staffPerformance,
      locationPerformance,
      topTrendingServices,
      from,
      to,
      limit,
      page,
      saleName: saleId ? await this.getSaleName(saleId, tenantId) : null,
    };
  }

  async exportToExcel(
    tenantId: string,
    from: string,
    to: string,
    type: string,
    saleId?: string,
  ): Promise<Buffer> {
    let data: any[] = [];
    let headers: string[] = [];

    // Lấy dữ liệu dựa trên type
    switch (type) {
      case 'revenueByStaff':
        const revenueData = await this.getRevenueByStaff(tenantId, from, to, 1000, 1, saleId);
        data = revenueData.data.map((item: any) => ({
          'Sale name': item.saleName,
          'Total revenue': `$${item.totalRevenue}`,
          'Deposits': `$${item.deposit}`,
        }));
        headers = ['Sale name', 'Total revenue', 'Deposits'];
        break;

      case 'staffPerformance':
        const staffData = await this.getStaffPerformance(tenantId, from, to, 1000, 1, saleId);
        data = staffData.data.map((item: any) => ({
          'Sale name': item.saleName,
          'Booking value': `$${item.bookingValue || item.totalRevenue || 0}`,
          'Bookings': item.totalBookings || 0,
          'Refund': `$${item.refund || 0}`,
          'AOV': `$${item.aov || (item.totalRevenue && item.totalBookings ? (item.totalRevenue / item.totalBookings).toFixed(2) : 0)}`,
        }));
        headers = ['Sale name', 'Booking value', 'Bookings', 'Refund', 'AOV'];
        break;

      case 'locationPerformance':
        const locationData = await this.getLocationPerformance(tenantId, from, to, 1000, 1);
        data = locationData.data.map((item: any) => ({
          'Location': item.locationName,
          'Total booking value': `$${item.totalRevenue}`,
          'Bookings': item.totalBookings,
          'AOV': `$${item.totalRevenue && item.totalBookings ? (item.totalRevenue / item.totalBookings).toFixed(2) : 0}`,
        }));
        headers = ['Location', 'Total booking value', 'Bookings', 'AOV'];
        break;

      case 'topTrendingServices':
        const servicesData = await this.getTopTrendingServicesForExport(tenantId, from, to, saleId);
        data = servicesData.data.map((item: any) => ({
          'Service name': item.serviceName,
          'Booking count': item.currentCount,
          '% Change': `${item.percentChange > 0 ? '+' : ''}${item.percentChange}%`,
        }));
        headers = ['Service name', 'Booking count', '% Change'];
        break;

      default:
        throw new Error(`Unsupported export type: ${type}`);
    }

    // Tạo workbook và worksheet
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(data);

    // Set column widths
    const columnWidths = headers.map(header => ({
      wch: Math.max(header.length, 15)
    }));
    worksheet['!cols'] = columnWidths;

    // Thêm worksheet vào workbook
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Details');

    // Tạo buffer từ workbook
    const excelBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    
    return excelBuffer;
  }

  // Optimized method for export - simplified query
  async getTopTrendingServicesForExport(
    tenantId: string,
    from: string,
    to: string,
    saleId?: string
  ) {
    const { fromDate, toDate } = this.normalizeDateRange(from, to);
    
    // Simplified query - only get current period data for export
    const currentQb = this.serviceBookingRepo
      .createQueryBuilder("sb")
      .leftJoin("services", "s", "s.id = sb.service_id")
      .select("sb.service_id", "serviceId")
      .addSelect("s.name", "serviceName")
      .addSelect("COUNT(sb.id)", "currentCount")
      .where("sb.tenant_id = :tenantId", { tenantId })
      .andWhere("sb.created_at BETWEEN :from AND :to", { from: fromDate, to: toDate })
      .groupBy("sb.service_id")
      .addGroupBy("s.name")
      .orderBy("COUNT(sb.id)", "DESC");

    if (saleId) {
      currentQb.andWhere("sb.created_by_employee_id = :saleId", { saleId });
    }

    const current = await currentQb.getRawMany();

    // For export, we'll set previousCount to 0 and percentChange to 0 for simplicity
    const data = current.map((c) => ({
      serviceId: c.serviceId,
      serviceName: c.serviceName || `Service ${c.serviceId?.substring(0, 8)}`,
      currentCount: Number(c.currentCount || 0),
      previousCount: 0,
      percentChange: 0,
    }));

    return {
      tenantId,
      from,
      to,
      total: data.length,
      data,
    };
  }
}
