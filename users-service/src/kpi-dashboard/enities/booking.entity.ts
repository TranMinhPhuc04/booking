import { Entity, PrimaryColumn, Column, OneToMany } from "typeorm";
import { ServiceBooking } from "./service-booking.entity";

@Entity("bookings")
export class Booking {
  @PrimaryColumn("char", {
    length: 36,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  id: string;

  @Column({
    type: "varchar",
    name: "first_name",
    nullable: false,
    length: 255,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  firstName: string;

  @Column({
    type: "varchar",
    name: "last_name",
    nullable: false,
    length: 255,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  lastName: string;

  @Column({
    type: "varchar",
    nullable: true,
    length: 255,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  email: string;

  @Column({
    type: "varchar",
    nullable: false,
    length: 255,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  phone: string;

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
    type: "timestamp",
    name: "appointment_time",
    nullable: true,
  })
  appointmentTime: Date;

  @Column({
    type: "enum",
    enum: ["Waiting", "Cancel", "Done", "Refund", "Reschedule", "Pending"],
    default: "Waiting",
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  status: "Waiting" | "Cancel" | "Done" | "Refund" | "Reschedule" | "Pending";

  @Column({
    type: "varchar",
    name: "payment_status",
    nullable: false,
    length: 255,
    default: "Pending",
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  paymentStatus: string;

  @Column({
    type: "varchar",
    name: "payment_method",
    nullable: false,
    length: 255,
    default: "Cash",
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  paymentMethod: string;

  @Column({
    type: "varchar",
    name: "discount_code",
    nullable: true,
    length: 255,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  discountCode: string;

  @Column({
    type: "text",
    name: "booking_note",
    nullable: true,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  bookingNote: string;

  @Column({
    name: "status_request",
    type: "enum",
    enum: ["Pending", "Approved", "Rejected", "AnyTherapist"],
    default: "Pending",
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  statusRequest: "Pending" | "Approved" | "Rejected" | "AnyTherapist";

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
    type: "char",
    name: "location_id",
    nullable: true,
    length: 36,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  locationId: string;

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
    type: "json",
    nullable: true,
  })
  comments: any;

  @Column({
    name: "deposit_amount",
    type: "bigint",
    nullable: true,
    default: 0,
  })
  depositAmount: number;

  @Column({
    type: "bigint",
    nullable: true,
    default: 0,
  })
  balance: number;

  @Column({
    type: "char",
    name: "payment_intent_id",
    nullable: true,
    length: 36,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  paymentIntentId: string;

  @Column({
    type: "char",
    name: "booking_code",
    nullable: true,
    length: 36,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  bookingCode: string;

  @Column({
    name: "total_bill",
    type: "bigint",
    nullable: true,
    default: 0,
  })
  totalBill: number;

  @Column({
    type: "varchar",
    name: "booking_source",
    nullable: true,
    length: 255,
    default: "Website",
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  bookingSource: string;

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
    type: "json",
    name: "payment_detail",
    nullable: true,
  })
  paymentDetail: any;

  @Column({
    type: "bigint",
    nullable: true,
    default: 0,
  })
  discount: number;

  @Column({
    type: "bigint",
    name: "voucher_price",
    nullable: true,
    default: 0,
  })
  voucherPrice: number;

  @Column({
    type: "bigint",
    name: "custom_deposit",
    nullable: true,
    default: 0,
  })
  customDeposit: number;

  @Column({
    type: "tinyint",
    name: "is_custom_deposit",
    width: 1,
    nullable: true,
  })
  isCustomDeposit: boolean;

  @Column({
    type: "float",
    name: "stripe_afterpay_fee",
    nullable: true,
  })
  stripeAfterpayFee: number;

  @Column({
    type: "float",
    name: "stripe_card_fee",
    nullable: true,
  })
  stripeCardFee: number;

  @Column({
    type: "json",
    name: "photo_payment_receipt",
    nullable: true,
  })
  photoPaymentReceipt: any;

  @Column({
    type: "float",
    name: "fee_amount",
    nullable: true,
    default: 0,
  })
  feeAmount: number;

  @Column({
    type: "json",
    name: "consentform_links",
    nullable: true,
  })
  consentformLinks: any;

  @Column({
    type: "timestamp",
    name: "checkout_expires_at",
    nullable: true,
  })
  checkoutExpiresAt: Date;

  @OneToMany(() => ServiceBooking, (serviceBooking) => serviceBooking.booking)
  serviceBookings: ServiceBooking[];
}
