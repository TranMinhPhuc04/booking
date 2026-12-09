import { Entity, PrimaryColumn, Column } from "typeorm";

@Entity("roles_2")
export class Role2 {
  @PrimaryColumn({
    type: "char",
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  id: string;

  @Column({
    type: "varchar",
    length: 150,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  name: string;

  @Column({
    type: "varchar",
    length: 100,
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  code: string;

  @Column({
    type: "text",
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
    nullable: true,
  })
  description?: string;

  @Column({
    type: "enum",
    enum: ["ACTIVE", "DEACTIVE", "BANNED"],
    default: "ACTIVE",
    charset: "utf8mb4",
    collation: "utf8mb4_unicode_ci",
  })
  status: "ACTIVE" | "DEACTIVE" | "BANNED";

  @Column({
    name: "is_system",
    type: "tinyint",
    width: 1,
    default: 0,
  })
  isSystem: boolean;

  @Column({
    name: "is_super_admin",
    type: "tinyint",
    width: 1,
    default: 0,
  })
  isSuperAdmin: boolean;

  @Column({
    name: "deleted_at",
    type: "timestamp",
    nullable: true,
  })
  deletedAt?: Date;

  @Column({
    name: "created_at",
    type: "timestamp",
    nullable: true,
    default: () => "CURRENT_TIMESTAMP",
  })
  createdAt?: Date;

  @Column({
    name: "updated_at",
    type: "timestamp",
    nullable: true,
    default: () => "CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP",
  })
  updatedAt?: Date;
}
