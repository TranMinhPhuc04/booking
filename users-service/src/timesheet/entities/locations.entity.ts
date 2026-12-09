import { Entity, Column, PrimaryColumn, Index } from 'typeorm';

@Entity('locations')
export class LocationsEntity {
  @PrimaryColumn('char', { length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ name: 'brand_id', type: 'char', length: 36, nullable: true })
  brand_id?: string;

  @Column({ name: 'tenant_id', type: 'char', length: 36, nullable: true })
  @Index('idx_location_tenant')
  tenant_id?: string;

  @Column({ type: 'json' })
  address: any;

  @Column({ type: 'json' })
  contact: any;

  @Column({ name: 'business_hours', type: 'json' })
  business_hours: {
    monday?: { open: string; close: string; is_open: boolean };
    tuesday?: { open: string; close: string; is_open: boolean };
    wednesday?: { open: string; close: string; is_open: boolean };
    thursday?: { open: string; close: string; is_open: boolean };
    friday?: { open: string; close: string; is_open: boolean };
    saturday?: { open: string; close: string; is_open: boolean };
    sunday?: { open: string; close: string; is_open: boolean };
  };

  @Column({ type: 'enum', enum: ['ACTIVE', 'INACTIVE'], default: 'ACTIVE' })
  @Index('idx_location_status')
  status: 'ACTIVE' | 'INACTIVE';

  @Column({ name: 'created_by_admin_id', type: 'char', length: 36 })
  created_by_admin_id: string;

  @Column({ name: 'created_at', type: 'timestamp', nullable: true })
  created_at?: Date;

  @Column({ name: 'updated_at', type: 'timestamp', nullable: true })
  updated_at?: Date;

  @Column({ type: 'varchar', length: 255, nullable: true })
  timezone?: string;

  @Column({ type: 'int', nullable: true })
  lat?: number;

  @Column({ name: 'long', type: 'int', nullable: true })
  long?: number;
}
