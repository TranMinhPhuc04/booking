import { Entity, Column, PrimaryColumn, Index } from 'typeorm';

@Entity('timesheet')
export class TimesheetEntity {
  @PrimaryColumn('char', { length: 36 })
  id: string;

  @Column({ name: 'tenant_id', type: 'char', length: 36 })
  @Index('idx_timesheet_tenant')
  tenant_id: string;

  @Column({ name: 'user_id', type: 'char', length: 36 })
  @Index('idx_timesheet_user')
  user_id: string;

  @Column({ type: 'varchar', length: 100 })
  firstname: string;

  @Column({ type: 'varchar', length: 100 })
  lastname: string;

  // Use new_role_id (UUID) instead of legacy role_id
  @Column({ name: 'new_role_id', type: 'char', length: 36, nullable: true })
  @Index('idx_timesheet_new_role')
  new_role_id?: string;

  @Column({ name: 'role_name', type: 'varchar', length: 100, nullable: true })
  role_name?: string;

  @Column({ name: 'location_id', type: 'char', length: 36 })
  @Index('idx_timesheet_loc_time')
  location_id: string;

  @Column({ name: 'location_name', type: 'varchar', length: 255 })
  location_name: string;

  @Column({ name: 'checkin_at', type: 'json' })
  @Index('idx_timesheet_loc_time')
  checkin_at: Date[];

  @Column({ name: 'checkout_at', type: 'json', nullable: true })
  checkout_at?: Date[];

  @Column({ name: 'checkin_lat', type: 'json' })
  checkin_lat: number[];

  @Column({ name: 'checkin_lng', type: 'json' })
  checkin_lng: number[];

  @Column({ name: 'checkout_lat', type: 'json', nullable: true })
  checkout_lat?: number[];

  @Column({ name: 'checkout_lng', type: 'json', nullable: true })
  checkout_lng?: number[];

  @Column({ name: 'device_name', type: 'text', nullable: true })
  device_name?: string;

  @Column({ name: 'source_ip', type: 'varchar', length: 45, nullable: true })
  source_ip?: string;

  @Column({ name: 'created_at', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  created_at: Date;

  @Column({ name: 'checkin_date', type: 'date', generatedType: 'STORED', asExpression: 'DATE(JSON_UNQUOTE(JSON_EXTRACT(checkin_at, "$[0]")))' })
  @Index('uq_user_checkin_once_per_day')
  checkin_date: Date;

  @Column({ name: 'email', type: 'varchar', length: 255, nullable: true })
  email?: string;

  @Column({ name: 'total_hours', type: 'decimal', precision: 5, scale: 2, nullable: true })
  total_hours?: number;

  @Column({ name: 'timezone_offset', type: 'varchar', length: 6, default: '+10:00' })
  timezone_offset: string;

  @Column({ name: 'status', type: 'enum', enum: ['ACTIVE', 'COMPLETED', 'CANCELLED'], default: 'ACTIVE' })
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';

  @Column({ name: 'updated_at', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' })
  updated_at: Date;

  @Column({ name: 'notes', type: 'text', nullable: true })
  notes?: string;
}
