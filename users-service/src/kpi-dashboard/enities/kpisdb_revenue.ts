import { Entity, Column, PrimaryColumn } from "typeorm";

@Entity("kpisdb_revenue")
export class KpisdbRevenueEntity {
  @PrimaryColumn({ type: "char", name: "tenant_id" })
  tenantId: string;

  @PrimaryColumn({ type: "date", name: "day" })
  day: string;

  @Column({
    type: "decimal",
    precision: 20,
    scale: 2,
    name: "revenue",
    nullable: true,
  })
  revenue?: string;

  @Column({ type: "char", name: "location_id", nullable: true })
  locationId?: string;
}
