import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Between, In, Not, Raw, Repository } from "typeorm";
import { ComparisonResult, ComparisonUtil } from "../../utils/comparison.util";
import { ServiceBooking } from "../../enities/service-booking.entity";
import { Booking } from "../../enities/booking.entity";
import { EmployeeProfile } from "../../../sales-management/entities/employee-profile.entity";
import { KpisdbBookingEntity } from "src/kpi-dashboard/enities/kpisdb_booking";
import { KpisdbDepositEntity } from "src/kpi-dashboard/enities/kpisdb_deposit";
import { KpisdbRevenueEntity } from "src/kpi-dashboard/enities/kpisdb_revenue";
import { KpisdbRemainingEntity } from "src/kpi-dashboard/enities/kpisdb_remaining";
import { KpisdbCancelEntity } from "src/kpi-dashboard/enities/kpisdb_cancel";
import { KpisdbBookingStatusEntity } from "src/kpi-dashboard/enities/kpisdb_booking_status";
import { KpisdbKpisEntity } from "src/kpi-dashboard/enities/kpisdb_kpis";
import { KpisdbDoneBookingEntity } from "src/kpi-dashboard/enities/kpisdb_done_booking";
import { KpiLocation } from "src/sales-management/entities/kpi-location.entity";
import { Kpi } from "src/sales-management/entities/kpi.entity";
import { PaymentHistoryServiceBooking } from "src/kpi-dashboard/enities/payment-history-service-booking.entity";

@Injectable()
export class BookingsService {
  constructor(
    @InjectRepository(ServiceBooking, "komo_booking_product")
    private readonly serviceBookingRepo: Repository<ServiceBooking>,
    @InjectRepository(Booking, "komo_booking_product")
    private readonly bookingRepo: Repository<Booking>,
    @InjectRepository(EmployeeProfile)
    private readonly employeeRepo: Repository<EmployeeProfile>,
    @InjectRepository(KpisdbBookingEntity, "komo_booking_product")
    private readonly bookingSummaryRepo: Repository<KpisdbBookingEntity>,
    @InjectRepository(KpisdbDepositEntity, "komo_booking_product")
    private readonly depositSummaryRepo: Repository<KpisdbDepositEntity>,
    @InjectRepository(KpisdbRevenueEntity, "komo_booking_product")
    private readonly revenueSummaryRepo: Repository<KpisdbRevenueEntity>,
    @InjectRepository(KpisdbRemainingEntity, "komo_booking_product")
    private readonly remainingSummaryRepo: Repository<KpisdbRemainingEntity>,
    @InjectRepository(KpisdbCancelEntity, "komo_booking_product")
    private readonly cancelSummaryRepo: Repository<KpisdbCancelEntity>,
    @InjectRepository(KpisdbBookingStatusEntity, "komo_booking_product")
    private readonly bookingStatusSummaryRepo: Repository<KpisdbBookingStatusEntity>,
    @InjectRepository(KpisdbKpisEntity, "komo_booking_product")
    private readonly kpisSummaryRepo: Repository<KpisdbKpisEntity>,
    @InjectRepository(KpisdbDoneBookingEntity, "komo_booking_product")
    private readonly doneBookingSummaryRepo: Repository<KpisdbDoneBookingEntity>,
    @InjectRepository(KpiLocation)
    private readonly kpiLocationRepo: Repository<KpiLocation>,
    @InjectRepository(Kpi)
    private readonly kpiRepo: Repository<Kpi>,
    @InjectRepository(PaymentHistoryServiceBooking, "komo_booking_product")
    private readonly paymentHistoryRepo: Repository<PaymentHistoryServiceBooking>
  ) {}

  private normalizeDateRange(
    from?: string,
    to?: string
  ): { fromDate?: Date; toDate?: Date } {
    if (!from || !to)
      return {
        fromDate: from ? new Date(from) : undefined,
        toDate: to ? new Date(to) : undefined,
      };
    const fromDate = new Date(from);
    const toDate = new Date(to);
    if (
      !Number.isNaN(fromDate.getTime()) &&
      !Number.isNaN(toDate.getTime()) &&
      fromDate.toDateString() === toDate.toDateString()
    ) {
      toDate.setHours(23, 59, 59, 999);
    }
    return { fromDate, toDate };
  }

  /**
   * Validates that the provided saleId corresponds to a sales employee
   * @param saleId - The employee ID to validate
   * @param tenantId - The tenant ID for security
   * @throws Error if employee not found or not a sales employee
   */
  private async validateSalesEmployee(
    saleId: string,
    tenantId: string
  ): Promise<void> {
    const employee = await this.employeeRepo.findOne({
      where: { id: saleId, tenantId },
      relations: ["role"],
    });

    if (!employee) {
      throw new Error(
        `Employee with ID ${saleId} not found for tenant ${tenantId}`
      );
    }

    if (!employee.role || employee.role.name !== "sale") {
      throw new Error(
        `Employee with ID ${saleId} is not a sales employee. Role: ${
          employee.role?.name || "none"
        }`
      );
    }
  }

  /**
   * Gets total revenue based on scheduledAt of service bookings with statusRequest = Done
   * Revenue = subtotalAfterDiscount - discount - voucherPrice
   * @param tenantId - The tenant ID
   * @param locationId - Optional location ID filter
   * @param saleId - Optional sales employee ID filter
   * @param from - Start date for filtering (scheduledAt)
   * @param to - End date for filtering (scheduledAt)
   * @returns Object containing total revenue and metadata
   */
  async getTotalRevenue(
    tenantId: string,
    locationId?: string,
    saleId?: string,
    from?: string,
    to?: string
  ) {
    if (!tenantId) {
      throw new Error("Tenant ID is required");
    }

    if (!from || !to) {
      throw new Error("Date range (from/to) is required");
    }

    // Chuẩn hoá khoảng ngày: from = đầu ngày, to = cuối ngày (23:59:59.999)
    const fromDate = new Date(from);
    fromDate.setHours(0, 0, 0, 0);
    const toDate = new Date(to);
    toDate.setHours(23, 59, 59, 999);
    console.log(
      `🔍 Revenue Debug: Date range from=${fromDate.toISOString()} to=${toDate.toISOString()}`
    );

    // Query service bookings directly based on scheduledAt with statusRequest = Done
    const whereCondition: any = {
      tenantId: tenantId,
      fromTime: Between(fromDate, toDate),
      statusRequest: "Done",
    };

    if (locationId || saleId) {
      whereCondition.booking = {};
      if (locationId) whereCondition.booking.locationId = locationId;
      if (saleId) whereCondition.booking.createdByEmployeeId = saleId;
    }

    const serviceBookings = await this.serviceBookingRepo.find({
      where: whereCondition,
      relations: ["booking"],
    });

    console.log(
      `🔍 Revenue Debug: Found ${serviceBookings.length} service bookings`
    );
    console.log(`🔍 Where condition:`, JSON.stringify(whereCondition, null, 2));

    if (serviceBookings.length === 0) {
      const testWhere: any = { ...whereCondition };
      delete testWhere.fromTime;
      const testBookings = await this.serviceBookingRepo.find({
        where: testWhere,
        relations: ["booking"],
        take: 3,
      });
      console.log(
        `🔍 Test query (no date filter): Found ${testBookings.length} service bookings`
      );
      if (testBookings.length > 0) {
        console.log(`🔍 Sample fromTime: "${testBookings[0].fromTime}"`);
        console.log(
          `🔍 Sample locationId: "${testBookings[0].booking?.locationId}"`
        );
        console.log(
          `🔍 Sample statusRequest: "${testBookings[0].statusRequest}"`
        );
      }
    }

    if (serviceBookings.length > 0) {
      console.log(
        `🔍 Sample booking: statusRequest=${serviceBookings[0].statusRequest}, fromTime=${serviceBookings[0].fromTime}`
      );
      console.log(
        `🔍 Sample depositAmount: ${serviceBookings[0].booking?.depositAmount}`
      );
      console.log(`🔍 Sample bookingId: ${serviceBookings[0].bookingId}`);
      console.log(
        `🔍 Sample locationId: ${serviceBookings[0].booking?.locationId}`
      );
    }

    // Lấy payment history cho các bookings
    const bookingIds = serviceBookings.map((sb) => sb.bookingId);
    console.log(`🔍 Booking IDs to query payment history:`, bookingIds);

    const paymentHistories =
      bookingIds.length > 0
        ? await this.paymentHistoryRepo.find({
            where: {
              bookingId: In(bookingIds),
            },
          })
        : [];

    console.log(`🔍 Payment histories found: ${paymentHistories.length}`);
    if (paymentHistories.length > 0) {
      console.log(`🔍 Sample payment history:`, paymentHistories[0]);
    }

    // Debug chi tiết từng service booking và booking liên quan
    console.log(`🧾 ServiceBookings Detail (Total=${serviceBookings.length}):`);
    serviceBookings.forEach((sb) => {
      console.log(
        `   SB[id=${sb.id}] bookingId=${sb.bookingId} status=${sb.statusRequest} fromTime=${sb.fromTime} deposit(SB)=${Number(
          (sb as any).depositAmount || 0
        )} subtotalAfterDiscount=${Number(
          (sb as any).subtotalAfterDiscount || 0
        )}`
      );
      if (sb.booking) {
        const b: any = sb.booking;
        console.log(
          `      -> Booking[id=${b.id}] locationId=${b.locationId} createdBy=${b.createdByEmployeeId} createdAt=${b.createdAt} deposit(Booking)=${Number(
            b.depositAmount || 0
          )} totalBill=${Number(b.totalBill || 0)} balance=${Number(
            b.balance || 0
          )}`
        );
      } else {
        console.log(`      -> Booking relation: null`);
      }
    });

    // Debug paid theo từng bookingId
    const paidByBookingDebug = new Map<string, number>();
    for (const ph of paymentHistories as any[]) {
      const id = ph.bookingId;
      const amount = Number(ph.amount || 0);
      paidByBookingDebug.set(id, (paidByBookingDebug.get(id) || 0) + amount);
    }
    console.log(`💳 Paid by bookingId:`);
    Array.from(paidByBookingDebug.entries()).forEach(([id, amt]) => {
      console.log(`   bookingId=${id}: paidTotal=${amt}`);
    });

    // Revenue = sum(ServiceBooking.depositAmount) + sum(paid theo bookingId duy nhất)
    const totalServiceDeposit = serviceBookings.reduce((sum, sb) => {
      return sum + Number(sb.depositAmount || 0);
    }, 0);

    const uniqueBookingIds = Array.from(
      new Set(serviceBookings.map((sb) => sb.bookingId).filter(Boolean))
    );
    const paidByBookings = uniqueBookingIds.reduce((sum, id) => {
      const paid = paymentHistories
        .filter((ph) => ph.bookingId === id)
        .reduce((s, ph) => s + Number(ph.amount || 0), 0);
      return sum + paid;
    }, 0);

    const totalRevenue = totalServiceDeposit + paidByBookings;
    console.log(
      `💰 Revenue Calc: serviceDeposit=${totalServiceDeposit}, paidByBookings=${paidByBookings}, total=${totalRevenue}`
    );

    console.log(`💰 Final Total Revenue: ${totalRevenue}`);

    return {
      tenantId,
      locationId,
      saleId,
      totalRevenue,
      from,
      to,
    };
  }

  /**
   * Gets open bookings value (services with status not DONE but confirmed) based on createdAt
   * Open booking value = deposit + balance
   * @param tenantId - The tenant ID
   * @param locationId - Optional location ID filter
   * @param saleId - Optional sales employee ID filter
   * @param from - Start date for filtering (createdAt)
   * @param to - End date for filtering (createdAt)
   *
   * @returns Object containing open bookings value and metadata
   */
  async getOpenBookingsValue(
    tenantId: string,
    locationId?: string,
    saleId?: string,
    from?: string,
    to?: string
  ) {
    if (!tenantId) {
      throw new Error("Tenant ID is required");
    }

    if (!from || !to) {
      throw new Error("Date range (from/to) is required");
    }

    // Extend to date to include the entire day
    const fromDate = new Date(from);
    const toDate = new Date(to);
    toDate.setHours(23, 59, 59, 999);

    // 1) Lọc Booking theo createdAt để tính Open booking value = totalBill
    const bookingsForValue = await this.bookingRepo.find({
      where: {
        tenantId: tenantId,
        locationId: locationId,
        createdByEmployeeId: saleId,
        createdAt: Between(fromDate, toDate),
      },
      // Không cần relations vì chỉ lấy totalBill
    });

    // Tính Open booking value
    let openBookingsValue = 0;
    if (saleId) {
      // Validate that the saleId corresponds to a sales employee
      await this.validateSalesEmployee(saleId, tenantId);

      // Query bookings for the specific sales employee
      const { fromDate, toDate } = this.normalizeDateRange(from, to);
      const bookings = await this.bookingRepo.find({
        where: {
          tenantId: tenantId,
          locationId: locationId,
          createdByEmployeeId: saleId,
          createdAt: Between(fromDate as Date, toDate as Date),
        },
        relations: ["serviceBookings"],
      });

      // Calculate total booking value from service bookings
      const bookingValue = bookings.reduce((total, booking) => {
        const serviceBookingValue =
          booking.serviceBookings?.reduce((serviceTotal, serviceBooking) => {
            return (
              serviceTotal + Number(serviceBooking.subtotalAfterDiscount || 0)
            );
          }, 0) || 0;
        return total + serviceBookingValue;
      }, 0);
      openBookingsValue = bookingValue;
    } else {
      // Open booking value = sum(totalBill) từ bookings được tạo trong khoảng thời gian
      openBookingsValue = bookingsForValue.reduce((total, booking) => {
        return total + Number((booking as any).totalBill || 0);
      }, 0);
    }

    // Open Booking Value: Chỉ tăng, không trừ (theo yêu cầu "mấy cục này chỉ tăng kh giảm")
    // Không trừ unscheduled services vì metrics chỉ tăng

    return {
      tenantId,
      locationId,
      saleId,
      openBookingsValue,
      from,
      to,
    };
  }

  /**
   * Gets open bookings count (services with status not DONE but confirmed) based on createdAt
   * Count = number of service bookings created in range with allowed statuses
   * @param tenantId - The tenant ID
   * @param locationId - Optional location ID filter
   * @param saleId - Optional sales employee ID filter
   * @param from - Start date for filtering (createdAt)
   * @param to - End date for filtering (createdAt)
   *
   * @returns Object containing open bookings count and metadata
   */
  async getOpenBookingsCount(
    tenantId: string,
    locationId?: string,
    saleId?: string,
    from?: string,
    to?: string
  ) {
    if (!tenantId) {
      throw new Error("Tenant ID is required");
    }

    if (!from || !to) {
      throw new Error("Date range (from/to) is required");
    }

    if (saleId) {
      // Validate that the saleId corresponds to a sales employee
      await this.validateSalesEmployee(saleId, tenantId);

      // Query bookings for the specific sales employee
      const { fromDate, toDate } = this.normalizeDateRange(from, to);
      const bookings = await this.bookingRepo.find({
        where: {
          tenantId: tenantId,
          locationId: locationId,
          createdByEmployeeId: saleId,
          createdAt: Between(fromDate as Date, toDate as Date),
        },
      });

      return {
        tenantId,
        locationId,
        saleId,
        openBookingsCount: bookings.length,
        from,
        to,
      };
    }

    // Extend to date to include the entire day
    const fromDate = new Date(from);
    const toDate = new Date(to);
    toDate.setHours(23, 59, 59, 999);

    // Đếm số lượng service bookings được tạo (không cần check statusRequest)
    const serviceBookings = await this.serviceBookingRepo.find({
      where: {
        tenantId: tenantId,
        createdAt: Between(fromDate, toDate),
        ...(locationId && { booking: { locationId } }),
        ...(saleId && { booking: { createdByEmployeeId: saleId } }),
      },
      relations: ["booking"],
    });

    console.log(
      `🔍 Found ${
        serviceBookings.length
      } service bookings (tenantId=${tenantId}, locationId=${locationId}, from=${fromDate.toISOString()}, to=${toDate.toISOString()})`
    );
    if (serviceBookings.length > 0) {
      console.log(
        `🔍 Sample service booking: createdAt=${serviceBookings[0].createdAt}, bookingId=${serviceBookings[0].bookingId}`
      );
    }

    return {
      tenantId,
      locationId,
      saleId,
      openBookingsCount: serviceBookings.length,
      from,
      to,
    };
  }

  /**
   * Compare open bookings VALUE with optional previous period
   */
  async getOpenBookingsValueWithCustomComparison(
    tenantId: string,
    saleId: string,
    locationId: string,
    {
      from,
      to,
      previousFrom,
      previousTo,
    }: { from: string; to: string; previousFrom?: string; previousTo?: string }
  ) {
    if (locationId) {
      return ComparisonUtil.compareMetric(
        (tenantId: string, locationId: string, from: string, to: string) =>
          this.getOpenBookingsValue(tenantId, locationId, saleId, from, to),
        tenantId,
        locationId,
        (response) => response.openBookingsValue,
        previousFrom && previousTo
          ? { from, to, previousFrom, previousTo }
          : { from, to }
      );
    } else {
      return ComparisonUtil.compareMetric(
        (tenantId: string, from: string, to: string) =>
          this.getOpenBookingsValue(tenantId, undefined, saleId, from, to),
        tenantId,
        (response) => response.openBookingsValue,
        previousFrom && previousTo
          ? { from, to, previousFrom, previousTo }
          : { from, to }
      );
    }
  }

  /**
   * Compare open bookings COUNT with optional previous period
   */
  async getOpenBookingsCountWithCustomComparison(
    tenantId: string,
    saleId: string,
    locationId: string,
    {
      from,
      to,
      previousFrom,
      previousTo,
    }: { from: string; to: string; previousFrom?: string; previousTo?: string }
  ) {
    if (locationId) {
      return ComparisonUtil.compareMetric(
        (tenantId: string, locationId: string, from: string, to: string) =>
          this.getOpenBookingsCount(tenantId, locationId, saleId, from, to),
        tenantId,
        locationId,
        (response) => response.openBookingsCount,
        previousFrom && previousTo
          ? { from, to, previousFrom, previousTo }
          : { from, to }
      );
    } else {
      return ComparisonUtil.compareMetric(
        (tenantId: string, from: string, to: string) =>
          this.getOpenBookingsCount(tenantId, undefined, saleId, from, to),
        tenantId,
        (response) => response.openBookingsCount,
        previousFrom && previousTo
          ? { from, to, previousFrom, previousTo }
          : { from, to }
      );
    }
  }

  /**
   * Gets total booking count created (based on Booking.createdAt)
   * @param tenantId - The tenant ID
   * @param locationId - Optional location ID filter
   * @param saleId - Optional sales employee ID filter
   * @param from - Start date for filtering (createdAt)
   * @param to - End date for filtering (createdAt)
   * @returns Object containing total booking count and metadata
   */
  async getTotalBookingCreated(
    tenantId: string,
    locationId?: string,
    saleId?: string,
    from?: string,
    to?: string
  ) {
    if (!tenantId) {
      throw new Error("Tenant ID is required");
    }

    if (!from || !to) {
      throw new Error("Date range (from/to) is required");
    }

    const bookings = await this.bookingRepo.find({
      where: {
        tenantId: tenantId,
        locationId: locationId,
        createdByEmployeeId: saleId,
        createdAt: Between(new Date(from), new Date(to)),
      },
    });

    return {
      tenantId,
      locationId,
      saleId,
      totalBookingCreated: bookings.length,
      from,
      to,
    };
  }

  /**
   * Gets treatment status counts based on scheduledAt
   * @param tenantId - The tenant ID
   * @param locationId - Optional location ID filter
   * @param saleId - Optional sales employee ID filter
   * @param from - Start date for filtering (scheduledAt)
   * @param to - End date for filtering (scheduledAt)
   * @returns Object containing treatment status counts and metadata
   */
  async getTreatmentStatus(
    tenantId: string,
    locationId?: string,
    saleId?: string,
    from?: string,
    to?: string
  ) {
    if (!tenantId) {
      throw new Error("Tenant ID is required");
    }

    if (!from || !to) {
      throw new Error("Date range (from/to) is required");
    }

    // Chuẩn hoá khoảng ngày: from = đầu ngày, to = cuối ngày (23:59:59.999)
    const fromDate = new Date(from);
    fromDate.setHours(0, 0, 0, 0);
    const toDate = new Date(to);
    toDate.setHours(23, 59, 59, 999);

    // Query service bookings based on scheduledAt (fromTime)
    const whereCondition: any = {
      tenantId,
      fromTime: Between(fromDate, toDate),
    };

    // Thêm locationId và saleId filters nếu có
    if (locationId || saleId) {
      whereCondition.booking = {};
      if (locationId) {
        whereCondition.booking.locationId = locationId;
      }
      if (saleId) {
        whereCondition.booking.createdByEmployeeId = saleId;
      }
    }

    const serviceBookings = await this.serviceBookingRepo.find({
      where: whereCondition,
      relations: ["booking"],
    });

    console.log(
      `🔍 Treatment Status Debug: Found ${serviceBookings.length} service bookings`
    );
    console.log(
      `🔍 Treatment Status Debug: locationId=${locationId}, from=${fromDate.toISOString()}, to=${toDate.toISOString()}`
    );

    // Count by status - chỉ filter cancel_reason cho Rejected status
    const statusCounts = serviceBookings.reduce(
      (acc, serviceBooking) => {
        const status = serviceBooking.statusRequest || "Unknown";

        // Chỉ đếm Rejected nếu cancel_reason không phải "incident"
        if (status === "Rejected") {
          const cancelReason = serviceBooking.cancelReason?.toLowerCase();
          if (cancelReason !== "incident") {
            acc[status] = (acc[status] || 0) + 1;
          }
        } else {
          // Các status khác đếm bình thường
          acc[status] = (acc[status] || 0) + 1;
        }

        return acc;
      },
      {} as Record<string, number>
    );

    // Tính cancelCount chỉ đếm Rejected (đã filter incident)
    const cancelCount = statusCounts["Rejected"] || 0;
    const doneCount = statusCounts["Done"] || 0;
    const awaitingCount = statusCounts["Approved"] || 0;
    const unscheduledCount = statusCounts["Undentified"] || 0;

    const total = serviceBookings.length;

    return {
      tenantId,
      locationId,
      saleId,
      statusCounts,
      cancelCount,
      doneCount,
      awaitingCount,
      unscheduledCount,
      total,
      from,
      to,
    };
  }

  /**
   * Gets total cancelled booking value for a tenant
   * @param tenantId - The tenant ID
   * @param locationId - Optional location ID filter
   * @param saleId - Optional sales employee ID filter
   * @param from - Start date for filtering
   * @param to - End date for filtering
   * @returns Object containing cancelled booking value and metadata
   */
  async getCancelBookingValue(
    tenantId: string,
    locationId?: string,
    saleId?: string,
    from?: string,
    to?: string
  ) {
    if (!tenantId) {
      throw new Error("Tenant ID is required");
    }

    if (!from || !to) {
      throw new Error("Date range (from/to) is required");
    }
    if (saleId) {
      // Validate that the saleId corresponds to a sales employee
      await this.validateSalesEmployee(saleId, tenantId);

      // Query bookings for the specific sales employee
      const { fromDate, toDate } = this.normalizeDateRange(from, to);
      const bookings = await this.bookingRepo.find({
        where: {
          tenantId: tenantId,
          locationId: locationId,
          createdByEmployeeId: saleId,
          createdAt: Between(fromDate as Date, toDate as Date),
          cancelReason: Not(
            Raw("LOWER(ServiceBooking.cancel_reason) != 'incident'")
          ), // Loại trừ incident (case insensitive)
        },
        relations: ["serviceBookings"],
      });

      return {
        tenantId,
        locationId,
        saleId,
        cancelBookingValue: bookings.reduce((total, booking) => {
          const canceledServicesValue =
            booking.serviceBookings?.reduce((serviceTotal, serviceBooking) => {
              const isCanceled =
                serviceBooking.statusRequest === "Rejected" ||
                serviceBooking.statusRequest === "Expired";
              return (
                serviceTotal +
                (isCanceled ? Number(serviceBooking.price || 0) : 0)
              );
            }, 0) || 0;
          return total + canceledServicesValue;
        }, 0),
        from,
        to,
      };
    }

    // Chuẩn hoá khoảng ngày: from = đầu ngày, to = cuối ngày (23:59:59.999)
    const fromDate = new Date(from);
    fromDate.setHours(0, 0, 0, 0);
    const toDate = new Date(to);
    toDate.setHours(23, 59, 59, 999);

    // Điều kiện lọc service bookings theo fromTime (ngày làm thực tế)
    const whereCondition: any = {
      tenantId,
      fromTime: Between(fromDate, toDate),
      statusRequest: "Rejected",
    };

    // Chỉ filter locationId nếu có locationId (giống booking-stats)
    if (locationId) {
      whereCondition.booking = {};
      whereCondition.booking.locationId = locationId;
    }

    // Query trực tiếp service_bookings để có dữ liệu realtime (giống getTreatmentStatus)
    const canceledServiceBookings = await this.serviceBookingRepo.find({
      where: whereCondition,
      relations: ["booking"],
    });

    console.log(
      `🔍 Cancel Booking Value Debug: Found ${canceledServiceBookings.length} canceled service bookings`
    );
    console.log(`🔍 Where condition:`, JSON.stringify(whereCondition, null, 2));

    // Filter out incident cancel reasons trong JavaScript
    const filteredCanceledBookings = canceledServiceBookings.filter((sb) => {
      const cancelReason = sb.cancelReason?.toLowerCase();
      return cancelReason !== "incident";
    });

    console.log(
      `🔍 Cancel Booking Value Debug: After filtering incident, found ${filteredCanceledBookings.length} canceled service bookings`
    );

    // Tính tổng giá trị cancel = sum(price) của các service bookings bị cancel
    const cancelBookingValue = filteredCanceledBookings.reduce(
      (total, serviceBooking) => {
        const price = Number(serviceBooking.price || 0);
        console.log(`💰 Canceled Service ${serviceBooking.id}: price=${price}`);
        return total + price;
      },
      0
    );

    console.log(`💰 Total Cancel Booking Value: ${cancelBookingValue}`);

    return {
      tenantId,
      locationId,
      cancelBookingValue,
      from,
      to,
    };
  }

  /**
   * Gets cancelled booking value with comparison to previous period
   * @param tenantId - The tenant ID
   * @param saleId - Sales employee ID
   * @param locationId - Location ID
   * @param options - Date range options including previous period
   * @returns Comparison result with current and previous values
   */
  async getCancelBookingValueWithCustomComparison(
    tenantId: string,
    saleId: string,
    locationId: string,
    {
      from,
      to,
      previousFrom,
      previousTo,
    }: { from: string; to: string; previousFrom?: string; previousTo?: string }
  ) {
    if (locationId) {
      return ComparisonUtil.compareMetric(
        (tenantId: string, locationId: string, from: string, to: string) =>
          this.getCancelBookingValue(tenantId, locationId, saleId, from, to),
        tenantId,
        locationId,
        (response) => response.cancelBookingValue,
        previousFrom && previousTo
          ? { from, to, previousFrom, previousTo }
          : { from, to }
      );
    } else {
      return ComparisonUtil.compareMetric(
        (tenantId: string, from: string, to: string) =>
          this.getCancelBookingValue(tenantId, undefined, saleId, from, to),
        tenantId,
        (response) => response.cancelBookingValue,
        previousFrom && previousTo
          ? { from, to, previousFrom, previousTo }
          : { from, to }
      );
    }
  }

  // cancel count
  async getCancelCount(
    tenantId: string,
    locationId?: string,
    saleId?: string,
    from?: string,
    to?: string
  ) {
    if (!tenantId) {
      throw new Error("Tenant ID is required");
    }

    if (!from || !to) {
      throw new Error("Date range (from/to) is required");
    }

    // Chuẩn hoá khoảng ngày: from = đầu ngày, to = cuối ngày (23:59:59.999)
    const fromDate = new Date(from);
    fromDate.setHours(0, 0, 0, 0);
    const toDate = new Date(to);
    toDate.setHours(23, 59, 59, 999);

    // Điều kiện lọc service bookings theo fromTime (ngày làm thực tế)
    const whereCondition: any = {
      tenantId,
      fromTime: Between(fromDate, toDate),
      statusRequest: "Rejected",
    };

    // Chỉ filter locationId nếu có locationId (giống booking-stats)
    if (locationId) {
      whereCondition.booking = {};
      whereCondition.booking.locationId = locationId;
    }

    if (saleId) {
      whereCondition.booking.createdByEmployeeId = saleId;
    }

    // Query trực tiếp service_bookings để có dữ liệu realtime (giống getTreatmentStatus)
    const canceledServiceBookings = await this.serviceBookingRepo.find({
      where: whereCondition,
      relations: ["booking"],
    });

    console.log(
      `🔍 Cancel Count Debug: Found ${canceledServiceBookings.length} canceled service bookings`
    );
    console.log(`🔍 Where condition:`, JSON.stringify(whereCondition, null, 2));

    // Filter out incident cancel reasons trong JavaScript
    const filteredCanceledBookings = canceledServiceBookings.filter((sb) => {
      const cancelReason = sb.cancelReason?.toLowerCase();
      return cancelReason !== "incident";
    });

    console.log(
      `🔍 Cancel Count Debug: After filtering incident, found ${filteredCanceledBookings.length} canceled service bookings`
    );

    return {
      tenantId,
      locationId,
      saleId,
      cancelCount: filteredCanceledBookings.length,
      from,
      to,
    };
  }

  async getCancelCountWithCustomComparison(
    tenantId: string,
    saleId: string,
    locationId: string,
    {
      from,
      to,
      previousFrom,
      previousTo,
    }: { from: string; to: string; previousFrom?: string; previousTo?: string }
  ) {
    if (locationId) {
      return ComparisonUtil.compareMetric(
        (tenantId: string, locationId: string, from: string, to: string) =>
          this.getCancelCount(tenantId, locationId, saleId, from, to),
        tenantId,
        locationId,
        (response) => response.cancelCount,
        previousFrom && previousTo
          ? { from, to, previousFrom, previousTo }
          : { from, to }
      );
    } else {
      return ComparisonUtil.compareMetric(
        (tenantId: string, from: string, to: string) =>
          this.getCancelCount(tenantId, undefined, saleId, from, to),
        tenantId,
        (response) => response.cancelCount,
        previousFrom && previousTo
          ? { from, to, previousFrom, previousTo }
          : { from, to }
      );
    }
  }

  //refund count
  async getBookingsRefundCount(
    tenantId: string,
    locationId?: string,
    saleId?: string,
    from?: string,
    to?: string
  ) {
    if (!tenantId) {
      throw new Error("Tenant ID is required");
    }

    if (!from || !to) {
      throw new Error("Date range (from/to) is required");
    }
    if (saleId) {
      await this.validateSalesEmployee(saleId, tenantId);

      const { fromDate, toDate } = this.normalizeDateRange(from, to);
      const bookings = await this.bookingRepo.find({
        where: {
          tenantId: tenantId,
          locationId: locationId,
          createdByEmployeeId: saleId,
          createdAt: Between(fromDate as Date, toDate as Date),
        },
        relations: ["serviceBookings"],
      });

      const refundCount = bookings.reduce((total, booking) => {
        const countForBooking =
          booking.serviceBookings?.reduce((serviceTotal, serviceBooking) => {
            const isRefund = serviceBooking.status === "Refund";
            return serviceTotal + (isRefund ? 1 : 0);
          }, 0) || 0;
        return total + countForBooking;
      }, 0);

      return {
        tenantId,
        locationId,
        saleId,
        refundCount,
        from,
        to,
      };
    }

    const bookings_refund = await this.bookingStatusSummaryRepo.find({
      where: {
        tenantId: tenantId,
        locationId: locationId,
        scheduleDay: Between(from, to),
      },
    });
    return {
      tenantId,
      locationId,
      refundCount: bookings_refund.reduce(
        (acc, booking) => acc + Number(booking.cancelCount || 0),
        0
      ),
      from,
      to,
    };
  }

  async getBookingsRefundCountWithCustomComparison(
    tenantId: string,
    saleId: string,
    locationId: string,
    {
      from,
      to,
      previousFrom,
      previousTo,
    }: { from: string; to: string; previousFrom?: string; previousTo?: string }
  ) {
    if (locationId) {
      return ComparisonUtil.compareMetric(
        (tenantId: string, locationId: string, from: string, to: string) =>
          this.getBookingsRefundCount(tenantId, locationId, saleId, from, to),
        tenantId,
        locationId,
        (response) => response.refundCount,
        previousFrom && previousTo
          ? { from, to, previousFrom, previousTo }
          : { from, to }
      );
    } else {
      return ComparisonUtil.compareMetric(
        (tenantId: string, from: string, to: string) =>
          this.getBookingsRefundCount(tenantId, undefined, saleId, from, to),
        tenantId,
        (response) => response.refundCount,
        previousFrom && previousTo
          ? { from, to, previousFrom, previousTo }
          : { from, to }
      );
    }
  }
  //refund value
  async getBookingsRefundValue(
    tenantId: string,
    locationId?: string,
    saleId?: string,
    from?: string,
    to?: string
  ) {
    if (!tenantId) {
      throw new Error("Tenant ID is required");
    }

    if (!from || !to) {
      throw new Error("Date range (from/to) is required");
    }
    if (saleId) {
      return {
        tenantId,
        locationId,
        saleId,
        bookingRefundValue: 0,
        from,
        to,
      };
    }
    // TODO: Implement this
    // BR043: Công thức tính Booking refund value
    // Tổng giá trị tiền của các booking đã bị refund
    return {
      tenantId,
      locationId,
      bookingRefundValue: 0,
      from,
      to,
    };
  }

  async getBookingsRefundValueWithCustomComparison(
    tenantId: string,
    saleId: string,
    locationId: string,
    {
      from,
      to,
      previousFrom,
      previousTo,
    }: { from: string; to: string; previousFrom?: string; previousTo?: string }
  ) {
    if (locationId) {
      return ComparisonUtil.compareMetric(
        (tenantId: string, locationId: string, from: string, to: string) =>
          this.getBookingsRefundValue(tenantId, locationId, saleId, from, to),
        tenantId,
        locationId,
        (response) => response.bookingRefundValue,
        previousFrom && previousTo
          ? { from, to, previousFrom, previousTo }
          : { from, to }
      );
    } else {
      return ComparisonUtil.compareMetric(
        (tenantId: string, from: string, to: string) =>
          this.getBookingsRefundValue(tenantId, undefined, saleId, from, to),
        tenantId,
        (response) => response.bookingRefundValue,
        previousFrom && previousTo
          ? { from, to, previousFrom, previousTo }
          : { from, to }
      );
    }
  }

  //deposit
  async getBookingsDepositValue(
    tenantId: string,
    locationId?: string,
    saleId?: string,
    from?: string,
    to?: string
  ) {
    if (saleId) {
      await this.validateSalesEmployee(saleId, tenantId);

      const bookings = await this.bookingRepo.find({
        where: {
          tenantId: tenantId,
          locationId: locationId,
          createdByEmployeeId: saleId,
          createdAt: Between(new Date(from), new Date(to)),
        },
        relations: ["serviceBookings"],
      });

      console.log(
        `🔍 Deposit Debug: Found ${bookings.length} bookings for deposit calculation`
      );
      if (bookings.length > 0) {
        console.log(
          `🔍 Sample booking: depositAmount=${bookings[0].depositAmount}, createdAt=${bookings[0].createdAt}`
        );
      }

      // Deposit: Chỉ tăng, không trừ - tính tất cả bookings được tạo
      const deposit = bookings.reduce((acc, b) => {
        const depositAmount = Number(b.depositAmount || 0);
        console.log(`💰 Booking ${b.id}: depositAmount=${depositAmount}`);
        return acc + depositAmount;
      }, 0);

      console.log(`💰 Total Deposit Collected: ${deposit}`);

      return {
        tenantId,
        locationId,
        saleId,
        deposit,
        from,
        to,
      };
    }

    // Extend to date to include the entire day
    const fromDate = new Date(from);
    const toDate = new Date(to);
    toDate.setHours(23, 59, 59, 999);

    // Lấy tất cả service bookings được tạo trong khoảng thời gian
    const serviceBookings = await this.serviceBookingRepo.find({
      where: {
        tenantId: tenantId,
        createdAt: Between(fromDate, toDate),
        ...(locationId && { booking: { locationId } }),
      },
      relations: ["booking"],
    });

    console.log(
      `🔍 Deposit Debug (no saleId): Found ${serviceBookings.length} service bookings for deposit calculation`
    );
    if (serviceBookings.length > 0) {
      console.log(
        `🔍 Sample service booking: depositAmount=${serviceBookings[0].booking?.depositAmount}, createdAt=${serviceBookings[0].createdAt}`
      );
    }

    // Deposit: Chỉ tăng, không trừ - tính theo service bookings deposit
    const deposit = serviceBookings.reduce((acc, sb) => {
      const depositAmount = Number(sb.depositAmount || 0);
      console.log(
        `💰 Service Booking ${sb.id}: depositAmount=${depositAmount}`
      );
      return acc + depositAmount;
    }, 0);

    console.log(`💰 Total Deposit Collected: ${deposit}`);

    return {
      tenantId,
      locationId,
      deposit,
      from,
      to,
    };
  }

  async getBookingsDepositValueWithCustomComparison(
    tenantId: string,
    saleId: string,
    locationId: string,
    {
      from,
      to,
      previousFrom,
      previousTo,
    }: { from: string; to: string; previousFrom?: string; previousTo?: string }
  ) {
    if (locationId) {
      return ComparisonUtil.compareMetric(
        (tenantId: string, locationId: string, from: string, to: string) =>
          this.getBookingsDepositValue(tenantId, locationId, saleId, from, to),
        tenantId,
        locationId,
        (response) => response.deposit,
        previousFrom && previousTo
          ? { from, to, previousFrom, previousTo }
          : { from, to }
      );
    } else {
      return ComparisonUtil.compareMetric(
        (tenantId: string, from: string, to: string) =>
          this.getBookingsDepositValue(tenantId, undefined, saleId, from, to),
        tenantId,
        (response) => response.deposit,
        previousFrom && previousTo
          ? { from, to, previousFrom, previousTo }
          : { from, to }
      );
    }
  }

  //remaining value
  async getBookingsRemainingValue(
    tenantId: string,
    locationId?: string,
    saleId?: string,
    from?: string,
    to?: string
  ) {
    if (saleId) {
      await this.validateSalesEmployee(saleId, tenantId);

      const bookings = await this.bookingRepo.find({
        where: {
          tenantId: tenantId,
          locationId: locationId,
          createdByEmployeeId: saleId,
        },
        relations: ["serviceBookings"],
      });

      // Extend to date to include the entire day
      const fromDate = new Date(from);
      const toDate = new Date(to);
      toDate.setHours(23, 59, 59, 999);

      // Balance: Chỉ tăng, không trừ - tính tất cả bookings được tạo trong khoảng thời gian
      const remaining = bookings.reduce((acc, b) => {
        // Chỉ tính bookings được tạo trong khoảng thời gian
        if (!b.createdAt) return acc;
        const created = new Date(b.createdAt);
        const inRange = created >= fromDate && created <= toDate;
        if (!inRange) return acc;
        return acc + Number(b.balance || 0);
      }, 0);

      return {
        tenantId,
        locationId,
        saleId,
        remaining,
        from,
        to,
      };
    }

    // Extend to date to include the entire day
    const fromDate = new Date(from);
    const toDate = new Date(to);
    toDate.setHours(23, 59, 59, 999);

    // Lấy tất cả bookings được tạo trong khoảng thời gian
    const bookings = await this.bookingRepo.find({
      where: {
        tenantId: tenantId,
        locationId: locationId,
        createdAt: Between(fromDate, toDate),
      },
    });

    // Balance: Chỉ tăng, không trừ - tính tất cả bookings được tạo
    const remaining = bookings.reduce((acc, booking) => {
      return acc + Number(booking.balance || 0);
    }, 0);

    return {
      tenantId,
      locationId,
      remaining,
      from,
      to,
    };
  }

  async getBookingsRemainingValueWithCustomComparison(
    tenantId: string,
    saleId: string,
    locationId: string,
    {
      from,
      to,
      previousFrom,
      previousTo,
    }: { from: string; to: string; previousFrom?: string; previousTo?: string }
  ) {
    if (locationId) {
      return ComparisonUtil.compareMetric(
        (tenantId: string, locationId: string, from: string, to: string) =>
          this.getBookingsRemainingValue(
            tenantId,
            locationId,
            saleId,
            from,
            to
          ),
        tenantId,
        locationId,
        (response) => response.remaining,
        previousFrom && previousTo
          ? { from, to, previousFrom, previousTo }
          : { from, to }
      );
    } else {
      return ComparisonUtil.compareMetric(
        (tenantId: string, from: string, to: string) =>
          this.getBookingsRemainingValue(tenantId, undefined, saleId, from, to),
        tenantId,
        (response) => response.remaining,
        previousFrom && previousTo
          ? { from, to, previousFrom, previousTo }
          : { from, to }
      );
    }
  }

  //revenue value
  async getBookingsRevenueValue(
    tenantId: string,
    locationId?: string,
    saleId?: string,
    from?: string,
    to?: string
  ) {
    // Chuẩn hoá khoảng ngày theo scheduledAt (fromTime)
    if (!from || !to) {
      throw new Error("Date range (from/to) is required");
    }
    const fromDate = new Date(from);
    fromDate.setHours(0, 0, 0, 0);
    const toDate = new Date(to);
    toDate.setHours(23, 59, 59, 999);

    // Điều kiện lọc service bookings Done theo fromTime
    const baseWhere: any = {
      tenantId: tenantId,
      statusRequest: "Done",
      fromTime: Between(fromDate, toDate),
    };

    // Gắn filter theo booking nếu có
    if (locationId || saleId) {
      baseWhere.booking = {} as any;
      if (locationId) baseWhere.booking.locationId = locationId;
      if (saleId) baseWhere.booking.createdByEmployeeId = saleId;
    }

    const serviceBookings = await this.serviceBookingRepo.find({
      where: baseWhere,
      relations: ["booking"],
    });

    // Lấy payment history theo bookingIds
    const bookingIds = serviceBookings.map((sb) => sb.bookingId);
    const paymentHistories = bookingIds.length
      ? await this.paymentHistoryRepo.find({
          where: { bookingId: In(bookingIds) },
        })
      : [];

    // Debug chi tiết từng service booking và booking liên quan
    console.log(`🧾 ServiceBookings (Done) Detail (Total=${serviceBookings.length}):`);
    serviceBookings.forEach((sb) => {
      console.log(
        `   SB[id=${sb.id}] bookingId=${sb.bookingId} status=${sb.statusRequest} fromTime=${sb.fromTime} deposit(SB)=${Number(
          (sb as any).depositAmount || 0
        )} subtotalAfterDiscount=${Number((sb as any).subtotalAfterDiscount || 0)}`
      );
      if (sb.booking) {
        const b: any = sb.booking;
        console.log(
          `      -> Booking[id=${b.id}] locationId=${b.locationId} createdBy=${b.createdByEmployeeId} createdAt=${b.createdAt} deposit(Booking)=${Number(
            b.depositAmount || 0
          )} totalBill=${Number(b.totalBill || 0)} balance=${Number(b.balance || 0)}`
        );
      } else {
        console.log(`      -> Booking relation: null`);
      }
    });

    // Revenue = sum(ServiceBooking.depositAmount) + sum(paid theo bookingId duy nhất)
    const totalServiceDeposit = serviceBookings.reduce((sum, sb) => {
      return sum + Number(sb.depositAmount || 0);
    }, 0);
    const uniqueBookingIds = Array.from(
      new Set(serviceBookings.map((sb) => sb.bookingId).filter(Boolean))
    );
    const paidByBookings = uniqueBookingIds.reduce((sum, id) => {
      const paid = paymentHistories
        .filter((ph) => ph.bookingId === id)
        .reduce((s, ph) => s + Number(ph.amount || 0), 0);
      return sum + paid;
    }, 0);
    const revenue = totalServiceDeposit + paidByBookings;
    console.log(
      `💰 Revenue (Done) Calc: serviceDeposit=${totalServiceDeposit}, paidByBookings=${paidByBookings}, total=${revenue}`
    );

    return {
      tenantId,
      locationId,
      saleId,
      revenue,
      from,
      to,
    };
  }

  async getBookingsRevenueValueWithCustomComparison(
    tenantId: string,
    saleId: string,
    locationId: string,
    {
      from,
      to,
      previousFrom,
      previousTo,
    }: { from: string; to: string; previousFrom?: string; previousTo?: string }
  ) {
    if (locationId) {
      return ComparisonUtil.compareMetric(
        (tenantId: string, locationId: string, from: string, to: string) =>
          this.getBookingsRevenueValue(tenantId, locationId, saleId, from, to),
        tenantId,
        locationId,
        (response) => response.revenue,
        previousFrom && previousTo
          ? { from, to, previousFrom, previousTo }
          : { from, to }
      );
    } else {
      return ComparisonUtil.compareMetric(
        (tenantId: string, from: string, to: string) =>
          this.getBookingsRevenueValue(tenantId, undefined, saleId, from, to),
        tenantId,
        (response) => response.revenue,
        previousFrom && previousTo
          ? { from, to, previousFrom, previousTo }
          : { from, to }
      );
    }
  }

  // booked revenue value
  async getBookedRevenueValue(
    tenantId: string,
    locationId?: string,
    saleId?: string,
    from?: string,
    to?: string
  ) {
    if (saleId) {
      await this.validateSalesEmployee(saleId, tenantId);
    }

    // Lấy service_bookings All time (không filter ngày), loại trừ các trạng thái không hợp lệ trên service_booking
    const sbWhere: any = {
      tenantId: tenantId,
      statusRequest: Not(
        In([
          "Pending",
          "Cancel",
          "Expired",
          "WaitingPayment",
          "Awaiting",
          "Done",
        ])
      ),
    };
    if (locationId || saleId) {
      sbWhere.booking = {} as any;
      if (locationId) sbWhere.booking.locationId = locationId;
      if (saleId) sbWhere.booking.createdByEmployeeId = saleId;
    }

    const serviceBookings = await this.serviceBookingRepo.find({
      where: sbWhere,
      relations: ["booking"],
    });

    // Chuẩn bị dữ liệu thanh toán theo bookingId
    const bookingIds = Array.from(
      new Set(serviceBookings.map((sb) => sb.bookingId).filter(Boolean))
    );
    const paymentHistories = bookingIds.length
      ? await this.paymentHistoryRepo.find({
          where: { bookingId: In(bookingIds) },
        })
      : [];
    const bookingPaidMap = new Map<
      string,
      { totalBill: number; deposit: number; paid: number }
    >();
    for (const sb of serviceBookings) {
      if (!sb.bookingId || !sb.booking) continue;
      const b = sb.booking as any;
      if (!bookingPaidMap.has(sb.bookingId)) {
        bookingPaidMap.set(sb.bookingId, {
          totalBill: Number(b.totalBill || 0),
          deposit: Number(b.depositAmount || 0),
          paid: 0,
        });
      }
    }
    for (const ph of paymentHistories) {
      const rec = bookingPaidMap.get((ph as any).bookingId);
      if (rec) rec.paid += Number((ph as any).amount || 0);
    }

    // Booked Revenue = sum(subtotalAfterDiscount) từ service_bookings hợp lệ (All time)
    // Ngoại lệ: nếu sb thuộc nhóm trạng thái fully-paid-bypass và (deposit + paid) >= totalBill thì KHÔNG cộng sb này
    const fullyPaidBypassStatuses = new Set<string>([
      "Undentified",
      "Approved",
      "InService",
      "Completed",
      "Rejected",
      "Complete",
      "Expired",
      "WaitingPayment",
      "Awaiting",
      "Done",
      "Pending",
      "AnyTherapist",
    ]);
    const bookedRevenue = serviceBookings.reduce((sum, sb: any) => {
      const rec = bookingPaidMap.get(sb.bookingId);
      if (
        rec &&
        sb.statusRequest &&
        fullyPaidBypassStatuses.has(sb.statusRequest)
      ) {
        const fullyPaid =
          rec.deposit >= rec.totalBill ||
          rec.deposit + rec.paid >= rec.totalBill;
        if (fullyPaid) return sum;
      }
      return sum + Number(sb.subtotalAfterDiscount || 0);
    }, 0);
    console.log(`💰 Total Booked Revenue: ${bookedRevenue}`);

    return {
      tenantId,
      locationId,
      saleId,
      revenue: bookedRevenue,
      from,
      to,
    };
  }

  /**
   * Gets projected revenue value (Booked Revenue + Revenue)
   * @param tenantId - The tenant ID
   * @param locationId - Optional location ID filter
   * @param saleId - Optional sales employee ID filter
   * @param from - Start date for filtering (scheduledAt)
   * @param to - End date for filtering (scheduledAt)
   *
   * @returns Object containing projected revenue value and metadata
   */
  async getProjectedRevenueValue(
    tenantId: string,
    locationId?: string,
    saleId?: string,
    from?: string,
    to?: string
  ) {
    if (saleId) {
      await this.validateSalesEmployee(saleId, tenantId);
    }

    console.log(`🔍 Projected Revenue Debug: Starting calculation`);

    // Lấy Booked Revenue (dựa trên createdAt)
    const bookedRevenue = await this.getBookedRevenueValue(
      tenantId,
      locationId,
      saleId,
      from,
      to
    );

    console.log(`🔍 Booked Revenue result: ${bookedRevenue.revenue}`);

    // Lấy Revenue (dựa trên scheduledAt)
    const revenue = await this.getTotalRevenue(
      tenantId,
      locationId,
      saleId,
      from,
      to
    );

    console.log(`🔍 Revenue result: ${revenue.totalRevenue}`);

    // Projected Revenue = Booked Revenue + Revenue
    const projectedRevenue = bookedRevenue.revenue + revenue.totalRevenue;

    console.log(
      `💰 Projected Revenue: ${projectedRevenue} = ${bookedRevenue.revenue} + ${revenue.totalRevenue}`
    );

    return {
      tenantId,
      locationId,
      saleId,
      projectedRevenue,
      bookedRevenue: bookedRevenue.revenue,
      revenue: revenue.totalRevenue,
      from,
      to,
    };
  }

  // KPI achieved and % completed per month (BR054)
  async getCompletedKpi(
    tenantId: string,
    locationId?: string,
    saleId?: string,
    from?: string,
    to?: string
  ) {
    if (saleId) {
      await this.validateSalesEmployee(saleId, tenantId);

      // Compute achieved: sum of service_bookings.subtotal_after_discount for this saleId
      const bookings = await this.bookingRepo.find({
        where: {
          tenantId: tenantId,
          locationId: locationId,
          createdByEmployeeId: saleId,
          createdAt: Between(new Date(from), new Date(to)),
        },
        relations: ["serviceBookings"],
      });

      const achieved = bookings.reduce((acc, b) => {
        const sbSum =
          b.serviceBookings?.reduce((sacc, sb) => {
            const isRejected = sb.statusRequest === "Rejected";
            return (
              sacc + (isRejected ? 0 : Number(sb.subtotalAfterDiscount || 0))
            );
          }, 0) || 0;
        return acc + sbSum;
      }, 0);

      // Compute target from KPIs for this sale over months in range
      const fromD = new Date(from);
      const toD = new Date(to);
      const fromMonth = fromD.getMonth() + 1;
      const toMonth = toD.getMonth() + 1;
      const fromYear = fromD.getFullYear();
      const toYear = toD.getFullYear();

      const kpis = await this.kpiRepo
        .createQueryBuilder("kpi")
        .leftJoinAndSelect("kpi.sale", "sale")
        .where("kpi.tenantId = :tenantId", { tenantId })
        .andWhere("sale.id = :saleId", { saleId })
        .andWhere("kpi.periodNumber BETWEEN :fromMonth AND :toMonth", {
          fromMonth,
          toMonth,
        })
        .andWhere("kpi.year BETWEEN :fromYear AND :toYear", {
          fromYear,
          toYear,
        })
        .getMany();
      const target = kpis.reduce((acc, k) => acc + Number(k.target || 0), 0);

      const CompletedKpiPercentage =
        target > 0 ? Number(((achieved / target) * 100).toFixed(2)) : 0;

      return {
        tenantId,
        locationId,
        saleId,
        CompletedKpiPercentage,
        from,
        to,
      };
    }
    //   const hasSale = !!saleId;
    //   const hasRange = !!from && !!to;
    //   const hasLocation = !!locationId;
    //   const query = `
    //     WITH
    //     /* Generate months from -> to */
    //     RECURSIVE months AS (
    //       SELECT DATE_FORMAT(STR_TO_DATE(DATE_FORMAT(?, '%Y-%m-01'), '%Y-%m-%d'), '%Y-%m') AS ym,
    //              STR_TO_DATE(DATE_FORMAT(?, '%Y-%m-01'), '%Y-%m-%d') AS d,
    //              STR_TO_DATE(DATE_FORMAT(?, '%Y-%m-01'), '%Y-%m-%d') AS end_d
    //       UNION ALL
    //       SELECT DATE_FORMAT(DATE_ADD(d, INTERVAL 1 MONTH), '%Y-%m'),
    //              DATE_ADD(d, INTERVAL 1 MONTH),
    //              end_d
    //       FROM months
    //       WHERE DATE_ADD(d, INTERVAL 1 MONTH) <= end_d
    //     ),
    //     /* KPI achieved = sum of service_bookings.subtotal_after_discount (exclude Rejected) */
    //     achieved AS (
    //       SELECT
    //         b.tenant_id,
    //         b.created_by_employee_id AS sale_id,
    //         DATE_FORMAT(sb.created_at,'%Y-%m') AS ym,
    //         SUM(COALESCE(sb.subtotal_after_discount,0)) AS kpi_achieved
    //       FROM komo_booking_product.service_bookings sb
    //       JOIN komo_booking_product.bookings b ON b.id = sb.booking_id
    //       WHERE b.tenant_id = ?
    //         ${hasSale ? "AND b.created_by_employee_id = ?" : ""}
    //         ${hasLocation ? "AND b.location_id = ?" : ""}
    //         AND (sb.status_request IS NULL OR sb.status_request <> 'Rejected')
    //       GROUP BY b.tenant_id, b.created_by_employee_id, DATE_FORMAT(sb.created_at,'%Y-%m')
    //     ),
    //     sel AS (
    //       SELECT ? AS sale_id
    //     )
    //     SELECT
    //       ? AS tenant_id,
    //       ${hasSale ? "?" : "NULL"} AS sale_id,
    //       ${hasLocation ? "?" : "NULL"} AS location_id,
    //       m.ym AS kpi_month,
    //       ROUND(COALESCE(SUM(CASE WHEN a.sale_id = s.sale_id THEN a.kpi_achieved END), 0), 2) AS kpi_achieved,
    //       MAX(CASE WHEN k.saleId = s.sale_id THEN k.target END) AS target,
    //       CASE WHEN MAX(CASE WHEN k.saleId = s.sale_id THEN k.target END) > 0
    //            THEN ROUND(COALESCE(SUM(CASE WHEN a.sale_id = s.sale_id THEN a.kpi_achieved END),0) / MAX(CASE WHEN k.saleId = s.sale_id THEN k.target END) * 100, 1)
    //            ELSE NULL END AS completed_kpi
    //     FROM months m
    //     CROSS JOIN sel s
    //     LEFT JOIN achieved a
    //       ON a.tenant_id = ?
    //      AND a.ym = m.ym
    //     LEFT JOIN komo_admin_product.kpis k
    //       ON DATE_FORMAT(STR_TO_DATE(CONCAT(k.year,'-',LPAD(k.periodNumber,2,'0'),'-01'),'%Y-%m-%d'),'%Y-%m') = m.ym
    //      AND k.tenant_id = ?
    //     GROUP BY m.ym
    //     ORDER BY m.ym;
    //   `;

    //   if (!hasRange) {
    //     throw new Error("from/to are required to compute KPI monthly range");
    //   }

    //   const params: any[] = [];
    //   // months generator needs from, from, to
    //   params.push(from, from, to);
    //   // fp CTE params
    //   params.push(tenantId);
    //   if (hasSale) params.push(saleId);
    //   if (hasLocation) params.push(locationId);
    //   // sel CTE (sale_id)
    //   params.push(saleId ?? null);
    //   // SELECT constants
    //   params.push(tenantId);
    //   if (hasSale) params.push(saleId);
    //   if (hasLocation) params.push(locationId);
    //   // achieved join tenant
    //   params.push(tenantId);
    //   // kpis join tenant
    //   params.push(tenantId);

    //   const rows = await this.bookingRepo.query(query, params);
    //   return rows;
    // }

    const fromMonth = new Date(from).getMonth() + 1;
    const fromYear = new Date(from).getFullYear();
    const toMonth = new Date(to).getMonth() + 1;
    const toYear = new Date(to).getFullYear();

    const completed_kpis = await this.kpisSummaryRepo.find({
      where: {
        tenantId: tenantId,
        locationId: locationId,
        day: Between(from, to),
      },
    });

    const completed_kpi = completed_kpis.reduce(
      (acc, kpi) => acc + Number(kpi.kpiAchieved || 0),
      0
    );

    // Get target KPI
    // Có 2 bảng kpiLocation và kpi
    // kpiLocation: locationId, kpiId, value = target kpi
    // kpi: id, tenantId, periodNumber, year

    // Lấy dữ liệu từ kpiLocation theo locationId
    const target_kpis_by_location = await this.kpiLocationRepo.find({
      where: {
        location_id: locationId,
      },
    });

    // Lấy tất cả các kpiId từ kpiLocation
    const all_kpi_ids_by_location = target_kpis_by_location.map(
      (kpi) => kpi.kpi_id
    );

    // Lấy dữ liệu từ kpi theo kpiId, tenantId, periodNumber
    const all_kpi_by_period = await this.kpiRepo.find({
      where: {
        id: In(all_kpi_ids_by_location),
        tenantId: tenantId,
        periodNumber: Between(fromMonth, toMonth),
        year: Between(fromYear, toYear),
      },
    });

    // Lấy tất cả các kpiId từ kpi
    const all_kpi_ids = all_kpi_by_period.map((kpi) => kpi.id);

    // Lấy dữ liệu từ kpiLocation theo kpiId, locationId
    const right_target_kpis_data = await this.kpiLocationRepo.find({
      where: {
        kpi_id: In(all_kpi_ids),
        location_id: locationId,
      },
    });

    // Tạo object kpiId theo periodNumber
    const kpiIdsByMonth = all_kpi_by_period.reduce<Record<number, string[]>>(
      (acc, kpi) => {
        const yearMonth = `${kpi.year}-${kpi.periodNumber}`;
        if (!acc[yearMonth]) {
          acc[yearMonth] = [];
        }
        acc[yearMonth].push(kpi.id);
        return acc;
      },
      {}
    );

    // Tạo object kpi target theo periodNumber
    const result: Record<string, number> = {};
    for (const [yearMonth, kpiIds] of Object.entries(kpiIdsByMonth)) {
      const locations = await this.kpiLocationRepo.find({
        where: {
          kpi_id: In(kpiIds),
        },
      });
      const [yearStr, monthStr] = yearMonth.split("-");
      const year = Number(yearStr);
      const month = Number(monthStr); // = 9

      // lấy số ngày trong tháng
      const daysInMonth = new Date(year, month, 0).getDate();
      const values = locations.reduce(
        (acc, location) => acc + Number(location.value || 0),
        0
      );
      result[yearMonth] = values / daysInMonth;
    }

    const finale_target_kpis = Object.values(result).reduce(
      (acc, value) => acc + value,
      0
    );

    return {
      tenantId,
      locationId,
      CompletedKpiPercentage: Number(
        ((completed_kpi / finale_target_kpis) * 100).toFixed(2)
      ),
      from,
      to,
    };
  }

  async getCompletedKpiWithCustomComparison(
    tenantId: string,
    saleId: string,
    locationId: string,
    {
      from,
      to,
      previousFrom,
      previousTo,
    }: { from: string; to: string; previousFrom?: string; previousTo?: string }
  ) {
    if (locationId) {
      return ComparisonUtil.compareMetric(
        (tenantId: string, locationId: string, from: string, to: string) =>
          this.getCompletedKpi(tenantId, locationId, saleId, from, to),
        tenantId,
        locationId,
        (response) => response.CompletedKpiPercentage,
        previousFrom && previousTo
          ? { from, to, previousFrom, previousTo }
          : { from, to }
      );
    } else {
      return ComparisonUtil.compareMetric(
        (tenantId: string, from: string, to: string) =>
          this.getCompletedKpi(tenantId, undefined, saleId, from, to),
        tenantId,
        (response) => response.CompletedKpiPercentage,
        previousFrom && previousTo
          ? { from, to, previousFrom, previousTo }
          : { from, to }
      );
    }
  }

  // Unscheduled summary
  async getUnscheduledSummary(tenantId: string, locationId?: string) {
    if (!tenantId) {
      throw new Error("Tenant ID is required");
    }
    if (!locationId) {
      throw new Error("Location ID is required");
    }

    const unscheduledServices = await this.serviceBookingRepo.find({
      where: {
        tenantId: tenantId,
        statusRequest: In(["Undentified"]),
        ...(locationId && { booking: { locationId } }),
      },
    });

    const totalValue = unscheduledServices.reduce(
      (acc, sb) => acc + Number(sb.subtotalAfterDiscount || 0),
      0
    );

    return {
      tenantId,
      locationId,
      unscheduledValue: totalValue,
      unscheduledCount: unscheduledServices.length,
    };
  }
}
