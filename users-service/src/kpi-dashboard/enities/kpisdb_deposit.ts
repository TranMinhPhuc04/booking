import { Entity, Column, PrimaryColumn } from "typeorm";

// Daily aggregated deposit and remaining per tenant
@Entity("kpisdb_deposit")
export class KpisdbDepositEntity {
  @PrimaryColumn({ type: "char", name: "tenant_id" })
  tenantId: string;

  @PrimaryColumn({ type: "date", name: "day" })
  day: string;

  @Column({
    type: "decimal",
    precision: 20,
    scale: 2,
    name: "deposit",
    nullable: true,
  })
  deposit?: string;

  @Column({ type: "char", name: "location_id", nullable: true })
  locationId?: string;
}
