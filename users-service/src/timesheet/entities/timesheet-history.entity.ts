import { Entity, Column, PrimaryColumn, Index } from 'typeorm';

@Entity('timesheet_history')
export class TimesheetHistoryEntity {
  @PrimaryColumn('char', { length: 36 })
  id: string;

  @Column({ name: 'timesheet_id', type: 'char', length: 36 })
  @Index('idx_th_timesheet')
  timesheet_id: string;

  @Column({ type: 'enum', enum: ['update', 'delete'] })
  @Index('idx_th_action')
  action: 'update' | 'delete';

  @Column({ name: 'old_data', type: 'json', nullable: true })
  old_data?: any;

  @Column({ name: 'new_data', type: 'json', nullable: true })
  new_data?: any;

  @Column({ name: 'edited_by', type: 'bigint', unsigned: true, nullable: true })
  edited_by?: number;

  @Column({ name: 'edited_by_name', type: 'varchar', length: 191, nullable: true })
  edited_by_name?: string;

  @Column({ name: 'edited_at', type: 'datetime', precision: 6, default: () => 'CURRENT_TIMESTAMP(6)' })
  @Index('idx_th_edited_at')
  edited_at: Date;

  @Column({ name: 'created_at', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  created_at: Date;
}
