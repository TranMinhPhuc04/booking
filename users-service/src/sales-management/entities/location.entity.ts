// src/sales-management/entities/location.entity.ts
import { Entity, PrimaryColumn, Column, OneToMany } from "typeorm";
import { KpiLocation } from "./kpi-location.entity";

@Entity("locations")
export class Location {
  @PrimaryColumn("char", { length: 36, collation: "utf8mb4_unicode_ci" })
  id: string;

  @Column({ type: "varchar", length: 255, collation: "utf8mb4_unicode_ci" })
  name: string;

  @Column({
    type: "char",
    length: 36,
    nullable: true,
    collation: "utf8mb4_unicode_ci",
  })
  brand_id?: string;

  @Column({
    type: "char",
    length: 36,
    nullable: true,
    collation: "utf8mb4_unicode_ci",
    name: "tenant_id",
  })
  tenantId?: string;

  @Column({ type: "json" })
  address: any;

  @Column({ type: "json" })
  contact: any;

  @Column({ type: "json" })
  business_hours: any;

  @Column({
    type: "enum",
    enum: ["ACTIVE", "INACTIVE"],
    default: "ACTIVE",
    collation: "utf8mb4_unicode_ci",
  })
  status: "ACTIVE" | "INACTIVE";

  @Column({
    type: "char",
    length: 36,
    name: "created_by_admin_id",
    collation: "utf8mb4_unicode_ci",
  })
  created_by_admin_id: string;

  @Column({ type: "timestamp", nullable: true })
  created_at?: Date;

  @Column({ type: "timestamp", nullable: true })
  updated_at?: Date;

  @OneToMany(() => KpiLocation, (kl) => kl.location)
  kpiLocations: KpiLocation[];
}
