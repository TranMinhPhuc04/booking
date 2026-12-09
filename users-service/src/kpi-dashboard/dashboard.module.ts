import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Booking } from "./enities/booking.entity";
import { Role } from "../sales-management/entities/role.entity";
import { EmployeeProfile } from "../sales-management/entities/employee-profile.entity";
import { BookingsService } from "./overview/bookings/bookings.service";
import { BookingsController } from "./overview/bookings/bookings.controller";
import { ServiceBooking } from "./enities/service-booking.entity";
import { BookingUtil } from "./utils/booking.util";
import { DashboardKpiService } from "./overview/kpi/kpi.service";
import { DashboardKpiController } from "./overview/kpi/kpi.controller";
import { DetailsController } from "./details/details.controller";
import { DetailsService } from "./details/details.service";
import { KpisdbBookingEntity } from "./enities/kpisdb_booking";
import { KpisdbDepositEntity } from "./enities/kpisdb_deposit";
import { KpisdbBookingStatusEntity } from "src/kpi-dashboard/enities/kpisdb_booking_status";
import { KpisdbRevenueEntity } from "./enities/kpisdb_revenue";
import { KpisdbRemainingEntity } from "./enities/kpisdb_remaining";
import { KpisdbCancelEntity } from "./enities/kpisdb_cancel";
import { KpisdbKpisEntity } from "./enities/kpisdb_kpis";
import { KpisdbDoneBookingEntity } from "./enities/kpisdb_done_booking";
import { EmployeeKpi } from "./enities/employee-kpi.entity";
import { PaymentHistoryServiceBooking } from "./enities/payment-history-service-booking.entity";
import { KpiLocation } from "src/sales-management/entities/kpi-location.entity";
import { Kpi } from "src/sales-management/entities/kpi.entity";
import { Location } from "src/sales-management/entities/location.entity";
import { Admin } from "./enities/admin.entity";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      EmployeeProfile,
      Role,
      KpiLocation,
      Kpi,
      Location,
      Admin,
    ]),
    TypeOrmModule.forFeature(
      [
        ServiceBooking,
        Booking,
        PaymentHistoryServiceBooking,
        KpisdbBookingEntity,
        KpisdbDepositEntity,
        KpisdbRevenueEntity,
        KpisdbRemainingEntity,
        KpisdbCancelEntity,
        KpisdbBookingStatusEntity,
        KpisdbKpisEntity,
        KpisdbDoneBookingEntity,
        EmployeeKpi,
      ],
      "komo_booking_product"
    ),
  ],
  providers: [
    BookingsService,
    BookingUtil,
    DashboardKpiService,
    DetailsService,
  ],
  controllers: [BookingsController, DashboardKpiController, DetailsController],
})
export class DashboardModule {}
