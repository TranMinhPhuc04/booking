import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn } from "typeorm";
import { Kpi } from "./kpi.entity";
import { Location } from "./location.entity";

@Entity("kpi_location")
export class KpiLocation {
  @PrimaryColumn("char", { length: 36 })
  kpi_id: string;

  @PrimaryColumn("char", { length: 36 })
  location_id: string;

  @Column("double", { default: 0 })
  value: number;

  @ManyToOne(() => Kpi, (kpi) => kpi.kpiLocations, { onDelete: "CASCADE" })
  @JoinColumn({ name: "kpi_id" })
  kpi: Kpi;

  @ManyToOne(() => Location, (loc) => loc.kpiLocations, { onDelete: "CASCADE" })
  @JoinColumn({ name: "location_id" })
  location: Location;
}
