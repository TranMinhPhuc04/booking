// src/sales-management/entities/kpi.entity.ts
import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  Column,
  JoinColumn,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
} from "typeorm";
import { EmployeeProfile } from "./employee-profile.entity";
import { KpiLocation } from "./kpi-location.entity";

@Entity("kpis")
export class Kpi {
  @PrimaryGeneratedColumn("uuid") id: string;

  @ManyToOne(() => EmployeeProfile, (sale) => sale.kpis, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "saleId" })
  sale: EmployeeProfile;
  @Column("char", { length: 36, nullable: false, name: "tenant_id" })
  tenantId: string;
  @Column({ type: "enum", enum: ["month", "quarter"] })
  timePeriod: "month" | "quarter";

  @Column({ type: "tinyint", unsigned: true }) periodNumber: number;
  @Column({ type: "smallint", unsigned: true }) year: number;
  @Column({ type: "decimal", precision: 15, scale: 2, nullable: true }) target:
    | number
    | null;
  @Column({ type: "smallint", unsigned: true, nullable: true, default: 0 })
  reminderDays: number | null;
  @Column({ default: false }) setAsDefault: boolean;
  @Column({ default: true }) active: boolean;

  @Column({
    type: "enum",
    enum: ["achieved", "not_achieved", "nearly_achieved"],
    nullable: true,
    default: null,
  })
  achievement: "achieved" | "not_achieved" | "nearly_achieved" | null;

  @OneToMany(() => KpiLocation, (kl) => kl.kpi)
  kpiLocations: KpiLocation[];

  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
}
