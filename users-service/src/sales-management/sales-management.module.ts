// src/sales-management/sales-management.module.ts
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { EmployeeProfile } from "./entities/employee-profile.entity";
import { Location } from "./entities/location.entity";
import { Kpi } from "./entities/kpi.entity";
import { KpiLocation } from "./entities/kpi-location.entity";
import { Role } from "./entities/role.entity";
import { Role2 } from "./entities/role2.entity";
import { TenantUser } from "./entities/tenant-user.entity";
import { PopupTracking } from "./entities/popup-tracking.entity";
import { SaleService } from "./sale/sale.service";
import { SaleController } from "./sale/sale.controller";
import { KpiService } from "./kpi/kpi.service";
import { KpiController } from "./kpi/kpi.controller";
import { Booking } from "../kpi-dashboard/enities/booking.entity";
import { ServiceBooking } from "../kpi-dashboard/enities/service-booking.entity";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      EmployeeProfile,
      Location,
      Kpi,
      KpiLocation,
      Role,
      Role2,
      TenantUser,
      PopupTracking,
    ]),
    // Register repositories for booking DB (used to compute KPI achieved)
    TypeOrmModule.forFeature([Booking, ServiceBooking], "komo_booking_product"),
  ],
  providers: [SaleService, KpiService],
  controllers: [SaleController, KpiController],
})
export class SalesManagementModule {}
