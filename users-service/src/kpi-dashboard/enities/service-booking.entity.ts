import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn } from "typeorm";
import { Booking } from "./booking.entity";

@Entity("service_bookings")
export class ServiceBooking {
  @PrimaryColumn("char", {
    length: 36,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  id: string;

  @Column({
    type: "char",
    name: "tenant_id",
    nullable: true,
    length: 36,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  tenantId: string;

  @Column({
    type: "char",
    name: "booking_id",
    nullable: false,
    length: 36,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  bookingId: string;

  @ManyToOne(() => Booking, (booking) => booking.serviceBookings)
  @JoinColumn({ name: "booking_id" })
  booking: Booking;

  @Column({
    type: "char",
    name: "therapist_id",
    nullable: false,
    length: 36,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  therapistId: string;

  @Column({
    type: "char",
    name: "service_id",
    nullable: false,
    length: 36,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  serviceId: string;

  @Column({
    type: "decimal",
    precision: 10,
    scale: 2,
    nullable: true,
  })
  price: number;

  @Column({
    type: "enum",
    enum: ["Waiting", "Cancel", "Done", "Refund", "Reschedule"],
    default: "Waiting",
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  status: "Waiting" | "Cancel" | "Done" | "Refund" | "Reschedule";

  @Column({
    name: "status_request",
    type: "enum",
    enum: ["Pending", "Approved", "Undentified", "Done", "Rejected", "AnyTherapist", "WaitingPayment", "Completed", "InService", "Expired"],
    default: "Pending",
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  statusRequest: "Pending" | "Approved" | "Undentified" | "Done" | "Rejected" | "AnyTherapist" | "WaitingPayment" | "Completed" | "InService" | "Expired";

  @Column({
    type: "varchar",
    name: "cancel_reason",
    nullable: true,
    length: 255,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  cancelReason: string;

  @Column({
    type: "tinyint",
    name: "finish_service",
    width: 1,
    default: 0,
  })
  finishService: boolean;

  @Column({
    type: "varchar",
    name: "payment_service_method",
    nullable: true,
    length: 255,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  paymentServiceMethod: string;

  @Column({
    type: "datetime",
    name: "from_time",
    nullable: true,
  })
  fromTime: Date;

  @Column({
    type: "datetime",
    name: "to_time",
    nullable: true,
  })
  toTime: Date;

  @Column({
    type: "timestamp",
    name: "created_at",
    nullable: true,
  })
  createdAt: Date;

  @Column({
    type: "timestamp",
    name: "updated_at",
    nullable: true,
  })
  updatedAt: Date;

  @Column({
    type: "timestamp",
    name: "deleted_at",
    nullable: true,
  })
  deletedAt: Date;

  @Column({
    type: "char",
    name: "brand_id",
    nullable: true,
    length: 36,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  brandId: string;

  @Column({
    type: "varchar",
    name: "booking_note",
    nullable: true,
    length: 255,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  bookingNote: string;

  @Column({
    type: "varchar",
    nullable: true,
    length: 255,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  color: string;

  @Column({
    type: "varchar",
    name: "created_by_employee_id",
    nullable: true,
    length: 255,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  createdByEmployeeId: string;

  @Column({
    type: "text",
    nullable: true,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  instructions: string;

  @Column({
    type: "varchar",
    name: "end_time",
    nullable: true,
    length: 255,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  endTime: string;

  @Column({
    type: "json",
    name: "photos_feature",
    nullable: true,
  })
  photosFeature: any;

  @Column({
    type: "json",
    name: "photos_after",
    nullable: true,
  })
  photosAfter: any;

  @Column({
    type: "json",
    name: "photos_before",
    nullable: true,
  })
  photosBefore: any;

  @Column({
    type: "float",
    name: "discount_amount",
    nullable: true,
  })
  discountAmount: number;

  @Column({
    type: "float",
    name: "deposit_ratio",
    nullable: true,
  })
  depositRatio: number;

  @Column({
    type: "float",
    name: "deposit_amount",
    nullable: true,
  })
  depositAmount: number;

  @Column({
    type: "float",
    name: "subtotal_after_discount",
    nullable: true,
  })
  subtotalAfterDiscount: number;

  @Column({
    type: "varchar",
    name: "service_booking_code",
    nullable: true,
    length: 255,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  serviceBookingCode: string;
}