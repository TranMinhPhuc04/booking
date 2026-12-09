import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('popup_tracking')
@Index(['tenantId', 'saleId', 'date'], { unique: true })
export class PopupTracking {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'tenant_id', type: 'varchar', length: 255 })
  tenantId: string;

  @Column({ name: 'sale_id', type: 'varchar', length: 255, nullable: true })
  saleId: string | null;

  @Column({ name: 'date', type: 'date' })
  date: string; // Format: YYYY-MM-DD

  @Column({ name: 'shown', type: 'boolean', default: true })
  shown: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
