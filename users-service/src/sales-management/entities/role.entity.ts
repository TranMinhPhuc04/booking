import { Entity, PrimaryGeneratedColumn, Column } from "typeorm";

@Entity("roles")
export class Role {
  @PrimaryGeneratedColumn({ type: "bigint", unsigned: true })
  id: string; // TypeORM sẽ trả về string cho bigint

  @Column({ nullable: true })
  name: string;

  @Column({
    name: "status",
    type: "enum",
    enum: ["ACTIVE", "DEACTIVE", "BANNED"],
    default: "ACTIVE",
  })
  status: "ACTIVE" | "DEACTIVE" | "BANNED";

  @Column({ name: "tenant_id", type: "bigint", unsigned: true, nullable: true })
  tenantId?: string;

  @Column({
    name: "created_by_admin_id",
    type: "char",
    length: 36,
    nullable: true,
  })
  createdByAdminId?: string;

  @Column({ name: "is_super_admin", type: "tinyint", width: 1, default: 0 })
  isSuperAdmin: boolean;

  @Column({ name: "guard_name", type: "varchar", length: 255, nullable: true })
  guardName?: string;

  @Column({ name: "view", type: "tinyint", width: 1, default: 0 })
  view: boolean;

  @Column({ name: "add", type: "tinyint", width: 1, default: 0 })
  add: boolean;

  @Column({ name: "edit", type: "tinyint", width: 1, default: 0 })
  edit: boolean;

  @Column({ name: "delete", type: "tinyint", width: 1, default: 0 })
  delete: boolean;

  @Column({ name: "approve", type: "tinyint", width: 1, default: 0 })
  approve: boolean;

  @Column({ name: "therapist", type: "varchar", length: 255, nullable: true })
  therapist?: string;

  @Column({ name: "deleted_at", type: "timestamp", nullable: true })
  deletedAt?: Date;

  @Column({ name: "created_at", type: "timestamp", nullable: true })
  createdAt?: Date;

  @Column({ name: "updated_at", type: "timestamp", nullable: true })
  updatedAt?: Date;
}
