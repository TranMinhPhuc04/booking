import { Entity, Column, PrimaryColumn } from "typeorm";

// Daily aggregated cancel counts/values per tenant
@Entity("kpisdb_cancel")
export class KpisdbCancelEntity {
  @PrimaryColumn({ type: "int", name: "tenant_id" })
  tenantId: number;

  @PrimaryColumn({ type: "date", name: "day" })
  day: string;

  @Column({ type: "int", name: "cancel_count", nullable: true })
  cancelCount?: number;

  @Column({
    type: "decimal",
    precision: 20,
    scale: 2,
    name: "cancel_value",
    nullable: true,
  })
  cancelValue?: string;

  @Column({ type: "char", name: "location_id", nullable: true })
  locationId?: string;
}
