import { Entity, Column, PrimaryColumn } from "typeorm";

@Entity("kpisdb_remaining")
export class KpisdbRemainingEntity {
  @PrimaryColumn({ type: "char", name: "tenant_id" })
  tenantId: string;

  @PrimaryColumn({ type: "date", name: "day" })
  day: string;

  @Column({
    type: "decimal",
    precision: 20,
    scale: 2,
    name: "remaining",
    nullable: true,
  })
  remaining?: string;

  @Column({ type: "char", name: "location_id", nullable: true })
  locationId?: string;
}
