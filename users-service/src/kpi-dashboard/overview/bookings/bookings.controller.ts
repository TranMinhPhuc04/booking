import { Controller, Get, Headers, Query } from "@nestjs/common";
import { BookingsService } from "./bookings.service";

@Controller("api/dashboard/overview/")
export class BookingsController {
  constructor(private readonly svc: BookingsService) {}

  // Booking value
  @Get("booking-value")
  async getOpenBookingsValue(
    @Headers("X-Tenant-Id") tenantId: string,
    @Query("locationId") locationId: string,
    @Query("saleId") saleId: string,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("comparedFrom") comparedFrom?: string,
    @Query("comparedTo") comparedTo?: string
  ) {
    const value = await this.svc.getOpenBookingsValue(
      tenantId,
      locationId as string,
      saleId as string,
      from as string,
      to as string
    );

    const compare_value =
      await this.svc.getOpenBookingsValueWithCustomComparison(
        tenantId,
        saleId as string,
        locationId as string,
        comparedFrom && comparedTo
          ? {
              from: from as string,
              to: to as string,
              previousFrom: comparedFrom as string,
              previousTo: comparedTo as string,
            }
          : {
              from: from as string,
              to: to as string,
            }
      );

    return {
      value,
      compare_value,
    };
  }

  // Booking count
  @Get("booking-count")
  async getOpenBookingsCount(
    @Headers("X-Tenant-Id") tenantId: string,
    @Query("locationId") locationId: string,
    @Query("saleId") saleId: string,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("comparedFrom") comparedFrom?: string,
    @Query("comparedTo") comparedTo?: string
  ) {
    const value = await this.svc.getOpenBookingsCount(
      tenantId,
      locationId as string,
      saleId as string,
      from as string,
      to as string
    );

    const comparisonRange =
      comparedFrom && comparedTo
        ? {
            from: from as string,
            to: to as string,
            previousFrom: comparedFrom as string,
            previousTo: comparedTo as string,
          }
        : { from: from as string, to: to as string };

    const compare_value =
      await this.svc.getOpenBookingsCountWithCustomComparison(
        tenantId,
        saleId as string,
        locationId as string,
        comparisonRange
      );

    return {
      value,
      compare_value,
    };
  }

  // Cancel booking value
  @Get("cancel-booking-value")
  async getCancelBookingValue(
    @Headers("X-Tenant-Id") tenantId: string,
    @Query("locationId") locationId: string,
    @Query("saleId") saleId: string,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("comparedFrom") comparedFrom?: string,
    @Query("comparedTo") comparedTo?: string
  ) {
    const value = await this.svc.getCancelBookingValue(
      tenantId,
      locationId as string,
      saleId as string,
      from as string,
      to as string
    );

    const comparisonRange =
      comparedFrom && comparedTo
        ? {
            from: from as string,
            to: to as string,
            previousFrom: comparedFrom as string,
            previousTo: comparedTo as string,
          }
        : { from: from as string, to: to as string };

    const compare_value =
      await this.svc.getCancelBookingValueWithCustomComparison(
        tenantId,
        saleId as string,
        locationId as string,
        comparisonRange
      );

    return {
      value,
      compare_value,
    };
  }

  // Cancel count
  @Get("cancel-count")
  async getCancelCount(
    @Headers("X-Tenant-Id") tenantId: string,
    @Query("locationId") locationId: string,
    @Query("saleId") saleId: string,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("comparedFrom") comparedFrom?: string,
    @Query("comparedTo") comparedTo?: string
  ) {
    const value = await this.svc.getCancelCount(
      tenantId,
      locationId as string,
      saleId as string,
      from as string,
      to as string
    );

    const comparisonRange =
      comparedFrom && comparedTo
        ? {
            from: from as string,
            to: to as string,
            previousFrom: comparedFrom as string,
            previousTo: comparedTo as string,
          }
        : { from: from as string, to: to as string };

    const compare_value = await this.svc.getCancelCountWithCustomComparison(
      tenantId,
      saleId as string,
      locationId as string,
      comparisonRange
    );

    return {
      value,
      compare_value,
    };
  }

  // Test treatment status
  @Get("test-treatment-status")
  async testTreatmentStatus(
    @Headers("X-Tenant-Id") tenantId: string,
    @Query("locationId") locationId?: string,
    @Query("from") from?: string,
    @Query("to") to?: string
  ) {
    return await this.svc.getTreatmentStatus(
      tenantId,
      locationId as string,
      undefined,
      from as string,
      to as string
    );
  }

  // Booking deposit value
  @Get("booking-deposit-value")
  async getBookingsDepositValue(
    @Headers("X-Tenant-Id") tenantId: string,
    @Query("locationId") locationId: string,
    @Query("saleId") saleId: string,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("comparedFrom") comparedFrom?: string,
    @Query("comparedTo") comparedTo?: string
  ) {
    const value = await this.svc.getBookingsDepositValue(
      tenantId,
      locationId as string,
      saleId as string,
      from as string,
      to as string
    );

    const comparisonRange =
      comparedFrom && comparedTo
        ? {
            from: from as string,
            to: to as string,
            previousFrom: comparedFrom as string,
            previousTo: comparedTo as string,
          }
        : { from: from as string, to: to as string };

    const compare_value =
      await this.svc.getBookingsDepositValueWithCustomComparison(
        tenantId,
        saleId as string,
        locationId as string,
        comparisonRange
      );

    return {
      value,
      compare_value,
    };
  }

  // Booking revenue value
  @Get("booking-revenue-value")
  async getBookingsRevenueValue(
    @Headers("X-Tenant-Id") tenantId: string,
    @Query("locationId") locationId: string,
    @Query("saleId") saleId: string,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("comparedFrom") comparedFrom?: string,
    @Query("comparedTo") comparedTo?: string
  ) {
    const value = await this.svc.getBookingsRevenueValue(
      tenantId,
      locationId as string,
      saleId as string,
      from as string,
      to as string
    );

    const comparisonRange =
      comparedFrom && comparedTo
        ? { from: comparedFrom as string, to: comparedTo as string }
        : { from: from as string, to: to as string };

    const compare_value =
      await this.svc.getBookingsRevenueValueWithCustomComparison(
        tenantId,
        saleId as string,
        locationId as string,
        comparisonRange
      );

    return {
      value,
      compare_value,
    };
  }

  // booked revenue value
  @Get("booked-revenue-value")
  async getBookedRevenueValue(
    @Headers("X-Tenant-Id") tenantId: string,
    @Query("locationId") locationId: string
  ) {
    const value = await this.svc.getBookedRevenueValue(
      tenantId,
      locationId as string
    );

    return {
      value,
    };
  }

  // Booking remaining value
  @Get("booking-remaining-value")
  async getBookingsRemainingValue(
    @Headers("X-Tenant-Id") tenantId: string,
    @Query("locationId") locationId: string,
    @Query("saleId") saleId: string,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("comparedFrom") comparedFrom?: string,
    @Query("comparedTo") comparedTo?: string
  ) {
    const value = await this.svc.getBookingsRemainingValue(
      tenantId,
      locationId as string,
      saleId as string,
      from as string,
      to as string
    );

    const comparisonRange =
      comparedFrom && comparedTo
        ? { from: comparedFrom as string, to: comparedTo as string }
        : { from: from as string, to: to as string };

    const compare_value =
      await this.svc.getBookingsRemainingValueWithCustomComparison(
        tenantId,
        saleId as string,
        locationId as string,
        comparisonRange
      );

    return {
      value,
      compare_value,
    };
  }

  // Completed KPI (monthly achieved and % completed)
  @Get("completed-kpi")
  async getCompletedKpi(
    @Headers("X-Tenant-Id") tenantId: string,
    @Query("locationId") locationId?: string,
    @Query("saleId") saleId?: string,
    @Query("from") from?: string,
    @Query("to") to?: string
  ) {
    if (!tenantId) {
      throw new Error("Missing X-Tenant-Id header");
    }
    const value = await this.svc.getCompletedKpi(
      tenantId,
      locationId,
      saleId,
      from,
      to
    );

    // const compare_value = await this.svc.getCompletedKpiWithCustomComparison(
    //   tenantId,
    //   locationId as string,
    //   {
    //     from: from as string,
    //     to: to as string,
    //   },
    // );
    return {
      value,
      // compare_value,
    };
  }

  // Unscheduled summary
  @Get("unscheduled-summary")
  async getUnscheduledSummary(
    @Headers("X-Tenant-Id") tenantId: string,
    @Query("locationId") locationId?: string
  ) {
    return this.svc.getUnscheduledSummary(tenantId, locationId);
  }
}
