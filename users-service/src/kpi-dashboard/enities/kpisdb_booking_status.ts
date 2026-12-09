import { Entity, Column, PrimaryColumn } from "typeorm";

// Daily aggregated booking status counts per tenant
@Entity("kpisdb_booking_status")
export class KpisdbBookingStatusEntity {
  @PrimaryColumn({ type: "char", name: "tenant_id" })
  tenantId: string;

  @PrimaryColumn({ type: "char", name: "location_id" })
  locationId: string;

  @PrimaryColumn({ type: "date", name: "schedule_day" })
  scheduleDay: string;

  @Column({ type: "int", name: "done_count", nullable: true })
  doneCount?: number;

  @Column({ type: "int", name: "awaiting_count", nullable: true })
  awaitingCount?: number;

  @Column({ type: "int", name: "cancel_count", nullable: true })
  cancelCount?: number;
}
