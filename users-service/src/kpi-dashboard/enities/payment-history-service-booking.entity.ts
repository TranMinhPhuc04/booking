import { Entity, PrimaryColumn, Column } from "typeorm";

@Entity("payment_history_service_bookings")
export class PaymentHistoryServiceBooking {
  @PrimaryColumn("char", {
    length: 36,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  id: string;

  @Column({
    type: "char",
    name: "booking_id",
    nullable: false,
    length: 36,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  bookingId: string;

  @Column({
    type: "varchar",
    name: "transaction_id",
    nullable: true,
    length: 255,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  transactionId: string;

  @Column({
    type: "varchar",
    name: "method",
    nullable: true,
    length: 255,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  method: string;

  @Column({
    type: "varchar",
    name: "payment_name",
    nullable: true,
    length: 255,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  paymentName: string;

  @Column({
    name: "amount",
    type: "decimal",
    precision: 12,
    scale: 2,
    nullable: false,
  })
  amount: number;

  @Column({
    type: "json",
    nullable: true,
  })
  images: any;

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
}
