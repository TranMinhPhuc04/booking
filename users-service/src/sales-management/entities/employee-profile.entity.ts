// src/sales-management/entities/employee-profile.entity.ts
import {
  Entity,
  PrimaryColumn,
  Column,
  OneToMany,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { Kpi } from "./kpi.entity";
import { Role } from "./role.entity";
import { Role2 } from "./role2.entity";

@Entity("employee_profiles")
export class EmployeeProfile {
  @PrimaryColumn({
    type: "char",
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  id: string;

  @Column({
    name: "tenant_id",
    type: "char",
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
    nullable: true,
  })
  tenantId?: string;

  @Column({
    name: "brand_id",
    type: "char",
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
    nullable: true,
  })
  brandId?: string;

  @Column({
    name: "first_name",
    type: "varchar",
    length: 255,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  firstName: string;

  @Column({
    name: "last_name",
    type: "varchar",
    length: 255,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
    nullable: true,
  })
  lastName?: string;

  @Column({
    name: "date_of_birth",
    type: "date",
    nullable: true,
  })
  dateOfBirth?: Date;

  @Column({
    name: "gender",
    type: "enum",
    enum: ["MALE", "FEMALE", "OTHER"],
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
    nullable: true,
  })
  gender?: "MALE" | "FEMALE" | "OTHER";

  @Column({
    type: "varchar",
    length: 255,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
    nullable: true,
  })
  avatar?: string;

  @Column({
    name: "payment_method",
    type: "varchar",
    length: 255,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
    nullable: true,
  })
  paymentMethod?: string;

  @Column({
    name: "account_number",
    type: "varchar",
    length: 255,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
    nullable: true,
  })
  accountNumber?: string;

  @Column({
    name: "bank_name",
    type: "varchar",
    length: 255,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
    nullable: true,
  })
  bankName?: string;

  @Column({
    name: "swift_code",
    type: "varchar",
    length: 255,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
    nullable: true,
  })
  swiftCode?: string;

  @Column({
    name: "is_verified",
    type: "tinyint",
    width: 1,
    default: 0,
  })
  isVerified: boolean;

  @Column({
    name: "created_by_admin_id",
    type: "char",
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
    nullable: true,
  })
  createdByAdminId?: string;

  @Column({
    name: "role_id",
    type: "char",
    collation: "utf8mb4_unicode_ci",
    nullable: true,
  })
  roleId?: string;

  @Column({
    name: "new_role_id",
    type: "char",
    collation: "utf8mb4_unicode_ci",
    nullable: true,
  })
  newRoleId?: string;

  @Column({
    type: "varchar",
    length: 255,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
    nullable: true,
  })
  specialty?: string;

  @Column({
    type: "json",
    nullable: true,
  })
  contact?: any;

  @Column({
    type: "json",
    nullable: true,
  })
  skills?: any;

  @Column({
    name: "years_of_experience",
    type: "int",
    nullable: true,
  })
  yearsOfExperience?: number;

  @Column({
    name: "certification_details",
    type: "text",
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
    nullable: true,
  })
  certificationDetails?: string;

  @Column({
    name: "status",
    type: "enum",
    enum: ["ACTIVE", "INACTIVE"],
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
    default: "ACTIVE",
  })
  status: "ACTIVE" | "INACTIVE";

  @Column({
    type: "json",
    nullable: true,
  })
  availability?: any;

  @Column({
    name: "rate_per_hour",
    type: "float",
    default: 0,
  })
  ratePerHour: number;

  @Column({
    name: "working_type",
    type: "enum",
    enum: ["fulltime", "parttime"],
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
    default: "fulltime",
  })
  workingType: "fulltime" | "parttime";

  @Column({
    type: "varchar",
    length: 7,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
    nullable: true,
  })
  color?: string;

  @Column({
    type: "varchar",
    length: 255,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
    nullable: true,
  })
  username?: string;

  @Column({
    type: "varchar",
    length: 255,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
    nullable: true,
  })
  password?: string;

  @Column({
    type: "varchar",
    length: 255,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
    nullable: true,
  })
  hash?: string;

  @Column({
    name: "created_at",
    type: "timestamp",
    nullable: true,
  })
  createdAt?: Date;

  @Column({
    name: "updated_at",
    type: "timestamp",
    nullable: true,
  })
  updatedAt?: Date;

  @Column({
    name: "deleted_at",
    type: "timestamp",
    nullable: true,
  })
  deletedAt?: Date;

  @Column({
    type: "varchar",
    length: 255,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
    nullable: true,
  })
  email?: string;

  // Relationships
  @ManyToOne(() => Role, { nullable: true })
  @JoinColumn({ name: "role_id" })
  role?: Role;

  @ManyToOne(() => Role2, { nullable: true })
  @JoinColumn({ name: "new_role_id" })
  newRole?: Role2;

  @OneToMany(() => Kpi, (kpi) => kpi.sale)
  kpis: Kpi[];
}
