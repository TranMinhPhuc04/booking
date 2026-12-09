import { Entity, Column, PrimaryColumn } from "typeorm";

// Daily aggregated done booking value/count per tenant
@Entity("kpisdb_done_booking")
export class KpisdbDoneBookingEntity {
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
    name: "close_booking_value",
    nullable: true,
  })
  closeBookingValue?: string;

  @Column({ type: "int", name: "open_booking_count", nullable: true })
  openBookingCount?: number;
}
