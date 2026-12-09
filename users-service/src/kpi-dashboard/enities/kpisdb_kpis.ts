// src/reporting/entities/daily-sales-kpi.view.ts
import { Entity, Column, Index, PrimaryColumn } from "typeorm";

@Index("idx_kpis_tenant_day", ["tenantId", "day"])
@Index("idx_kpis_sale_day", ["saleId", "day"])
@Index("idx_kpis_location_day", ["locationId", "day"])
@Entity({ name: "kpisdb_kpis", synchronize: false }) // <-- view đã tồn tại
export class KpisdbKpisEntity {
  @PrimaryColumn({ name: "tenant_id", type: "char", length: 36 })
  tenantId: string;

  @PrimaryColumn({ name: "sale_id", type: "varchar", length: 255 })
  saleId?: string;

  @PrimaryColumn({ name: "location_id", type: "char", length: 36 })
  locationId?: string;

  @PrimaryColumn({ name: "day", type: "date" })
  day?: string;

  @Column({
    name: "kpi_achieved",
    type: "double",
    precision: 18,
    scale: 2,
  })
  kpiAchieved?: number;
}
