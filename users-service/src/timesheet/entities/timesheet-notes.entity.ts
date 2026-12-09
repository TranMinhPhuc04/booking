import { Entity, Column, PrimaryColumn, Index } from 'typeorm';

@Entity('timesheet_notes')
export class TimesheetNotesEntity {
  @PrimaryColumn('char', { length: 36 })
  id: string;

  @Column({ name: 'timesheet_id', type: 'char', length: 36 })
  @Index('idx_tn_timesheet')
  timesheet_id: string;

  @Column({ 
    name: 'note_type', 
    type: 'enum', 
    enum: ['manual_correction', 'forgot_checkout', 'system_alert', 'manager_note'] 
  })
  @Index('idx_tn_type')
  note_type: 'manual_correction' | 'forgot_checkout' | 'system_alert' | 'manager_note';

  @Column({ type: 'text' })
  content: string;

  @Column({ name: 'created_by', type: 'bigint', unsigned: true, nullable: true })
  @Index('idx_tn_created_by')
  created_by?: number;

  @Column({ name: 'created_by_name', type: 'varchar', length: 191, nullable: true })
  created_by_name?: string;

  @Column({ name: 'created_at', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  @Index('idx_tn_created_at')
  created_at: Date;
}
