import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TimesheetController } from './timesheet.controller';
import { TimesheetService } from './timesheet.service';
import { TimesheetEntity } from './entities/timesheet.entity';
import { TimesheetHistoryEntity } from './entities/timesheet-history.entity';
import { TimesheetNotesEntity } from './entities/timesheet-notes.entity';
import { LocationsEntity } from './entities/locations.entity';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      TimesheetEntity,
      TimesheetHistoryEntity,
      TimesheetNotesEntity,
      LocationsEntity,
    ]),
    AuthModule,
  ],
  controllers: [TimesheetController],
  providers: [TimesheetService],
  exports: [TimesheetService],
})
export class TimesheetModule {}
