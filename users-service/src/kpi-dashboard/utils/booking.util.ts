import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Between, In, MoreThan, Repository } from "typeorm";
import { Booking } from "../enities/booking.entity";
import { ServiceBooking } from "../enities/service-booking.entity";
import { Role } from "../../sales-management/entities/role.entity";
import { EmployeeProfile } from "../../sales-management/entities/employee-profile.entity";

@Injectable()
export class BookingUtil {
  constructor(
    @InjectRepository(Booking, "komo_booking_product")
    private readonly bookingRepo: Repository<Booking>,
    @InjectRepository(ServiceBooking, "komo_booking_product")
    private readonly serviceBookingRepo: Repository<ServiceBooking>,
    @InjectRepository(EmployeeProfile)
    private readonly employeeRepo: Repository<EmployeeProfile>,
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
  ) {}

  private normalizeDateRange(from: string, to: string): { fromDate: Date; toDate: Date } {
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

  async getBookingsInfoByFilter(
    tenantId: string,
    from: string,
    to: string,
    statusRequest?: string[],
    roleName?: string[],
  ) {
    const targetRoles = roleName?.length ? roleName.map(r => r.toLowerCase()) : ["sale"];
    const statusRequestFilter = statusRequest?.length ? statusRequest : ["Pending"];

    // STEP 1: Lấy tất cả booking theo điều kiện
    const { fromDate, toDate } = this.normalizeDateRange(from, to);
    const bookings = await this.serviceBookingRepo.find({
      where: {
        tenantId,
        createdAt: Between(fromDate, toDate),
        depositAmount: MoreThan(0),
        subtotalAfterDiscount: MoreThan(0),
        statusRequest: In(statusRequestFilter),
      },
    });

    if (bookings.length === 0) {
      return {
        filteredBookingsCount: 0,
        filteredBookings: [],
        bookings: [],
      };
    }

    // STEP 2: Lấy employee theo danh sách ID
    const employeeIds = [...new Set(bookings.map(b => b.createdByEmployeeId))];

    const employees = await this.employeeRepo.find({
      where: {
        id: In(employeeIds),
        tenantId,
      },
    });

    const roleIds = [...new Set(employees.map(emp => emp.roleId))];

    // STEP 3: Lấy role tương ứng
    const roles = await this.roleRepo.find({
      where: {
        id: In(roleIds),
        tenantId,
      },
    });

    // STEP 4: Dùng Map để tra nhanh role name
    const roleMap = new Map(roles.map(role => [role.id, role.name?.toLowerCase() || ""]));
    const employeeMap = new Map(
      employees.map(emp => [emp.id, { ...emp, roleName: roleMap.get(emp.roleId) }])
    );

    // STEP 5: Lọc booking theo role
    const filteredBookings = bookings.filter(booking => {
      const employee = employeeMap.get(booking.createdByEmployeeId);
      return employee && targetRoles.includes(employee.roleName);
    });

    return {
      filteredBookingsCount: filteredBookings.length,
      filteredBookings,
    };
  }
}
