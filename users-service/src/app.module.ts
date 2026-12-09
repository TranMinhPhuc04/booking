// src/app.module.ts
import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import { SalesManagementModule } from "./sales-management/sales-management.module";
import { DashboardModule } from "./kpi-dashboard/dashboard.module";
import { TimesheetModule } from "./timesheet/timesheet.module";
import { AuthModule } from "./auth/auth.module";
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    // komo_admin_product database
    TypeOrmModule.forRoot({
      type: "mysql",
      host: process.env.DB_HOST,
      port: parseInt(process.env.DB_PORT, 10),
      username: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_DATABASE,
      autoLoadEntities: true,
      
      logging: ["error"],
      synchronize: false,
    }),
    // komo_booking_product database
    TypeOrmModule.forRoot({
      name: "komo_booking_product",
      type: "mysql",
      host: process.env.DB_HOST,
      port: parseInt(process.env.DB_PORT, 10),
      username: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_BOOKING_DATABASE,
      autoLoadEntities: true,
      logging: ["error"],
      synchronize: false,
    }),
    SalesManagementModule,
    DashboardModule,
    TimesheetModule,
    AuthModule,
  ],
})
export class AppModule {}
