import { Entity, PrimaryColumn, Column, Index } from "typeorm";

@Entity("tenant_user")
@Index(["userId", "tenantId"], { unique: true })
@Index(["userId"])
@Index(["tenantId"])
export class TenantUser {
  @PrimaryColumn({
    name: "user_id",
    type: "char",
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  userId: string;

  @PrimaryColumn({
    name: "tenant_id",
    type: "char",
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  tenantId: string;

  @Column({
    type: "varchar",
    length: 255,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
    nullable: true,
  })
  role?: string;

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
    name: "kpi_status",
    type: "tinyint",
    nullable: true,
    default: null,
  })
  kpiStatus?: boolean | null;
}
