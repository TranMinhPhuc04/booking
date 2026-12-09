import { Entity, PrimaryColumn, Column } from "typeorm";

@Entity("employee_kpis")
export class EmployeeKpi {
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
    type: "char",
    name: "employee_id",
    nullable: false,
    length: 36,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  employeeId: string;

  @Column({
    type: "varchar",
    name: "employee_name",
    nullable: false,
    length: 255,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  employeeName: string;

  @Column({
    type: "varchar",
    name: "role",
    nullable: false,
    length: 255,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  role: string;

  @Column({
    type: "decimal",
    precision: 12,
    scale: 2,
    nullable: false,
  })
  amount: number;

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
    type: "char",
    name: "tenant_id",
    nullable: true,
    length: 36,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  tenantId: string;
}
