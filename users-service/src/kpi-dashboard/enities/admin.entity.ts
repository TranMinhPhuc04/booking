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

@Entity("admins")
export class Admin {
  @PrimaryGeneratedColumn()
  id: number;

  @Column("char", { length: 36, nullable: false, name: "tenant_id" })
  tenantId: string;

  @Column("varchar", { length: 255, nullable: false, name: "name" })
  name: string;

  @Column("varchar", { length: 255, nullable: false, name: "email" })
  email: string;

  @Column("timestamp", { nullable: false, name: "email_verified_at" })
  emailVerifiedAt: Date;

  @Column("varchar", { length: 255, nullable: false, name: "password" })
  password: string;

  @Column("varchar", { length: 255, nullable: false, name: "hash" })
  hash: string;

  @Column("enum", {
    enum: ["active", "deactive", "banned"],
    default: "active",
  })
  status: "active" | "deactive" | "banned";

  @Column("char", { length: 36, nullable: true, name: "created_by_admin_id" })
  createdByAdminId: string;

  @Column("tinyint", { nullable: true, name: "is_super_admin" })
  isSuperAdmin: boolean;

  @Column("varchar", { length: 255, nullable: true, name: "remember_token" })
  rememberToken: string;

  @Column("timestamp", { name: "created_at", nullable: true })
  createdAt?: Date;

  @Column("timestamp", { name: "updated_at", nullable: true })
  updatedAt?: Date;

  @Column("timestamp", { name: "deleted_at", nullable: true })
  deletedAt?: Date;
}
