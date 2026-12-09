import { Entity, Column, PrimaryColumn } from "typeorm";

// Daily aggregated open booking value/count per tenant
@Entity("kpisdb_booking")
export class KpisdbBookingEntity {
  @PrimaryColumn({ type: "char", name: "tenant_id" })
  tenantId: string;

  @PrimaryColumn({ type: "char", name: "location_id" })
  locationId: string;

  @PrimaryColumn({ type: "date", name: "created_day" })
  createdDay: string;

  @PrimaryColumn({ type: "date", name: "schedule_day" })
  scheduleDay: string;

  @Column({
    type: "decimal",
    precision: 20,
    scale: 2,
    name: "open_booking_value",
    nullable: true,
  })
  openBookingValue?: string;

  @Column({ type: "int", name: "open_booking_count", nullable: true })
  openBookingCount?: number;
}
