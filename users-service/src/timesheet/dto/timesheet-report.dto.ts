import {
  IsString,
  IsNumber,
  IsOptional,
  IsEnum,
  IsDateString,
  IsUUID,
  Min,
  Max,
  IsArray,
} from 'class-validator';
import { Type } from 'class-transformer';

export class TimesheetReportRequestDto {
  @IsString()
  tenant_id: string | number; // Chấp nhận cả UUID (char(36)) và integer

  @IsOptional()
  @IsString()
  therapist_filter?: string; // "All therapist" dropdown

  @IsOptional()
  @IsString()
  location?: string; // Location filter

  @IsDateString()
  from: string; // Date range start

  @IsDateString()
  to: string; // Date range end

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  page?: number = 1;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  @Type(() => Number)
  limit?: number = 20;

  @IsOptional()
  @IsEnum(['asc', 'desc'])
  sort_order?: 'asc' | 'desc' = 'asc';

  @IsOptional()
  @IsString()
  sort_by?: 'username' | 'name' | 'email' | 'role' | 'total_hours' = 'username';
}

export class DailyHoursDto {
  date: string; // YYYY-MM-DD format
  checkin_time?: string; // HH:MM format
  checkout_time?: string; // HH:MM format
  total_hours?: number; // Total hours worked
  status: 'working' | 'off' | 'partial'; // Day status
}

export class TherapistTimesheetDto {
  no: number; // Row number
  username: string;
  name: string;
  email: string;
  role: string;
  location: string;
  total_hours: number;
  daily_hours: DailyHoursDto[]; // Array of daily hours
}

export class TimesheetReportResponseDto {
  success: boolean;
  data: {
    therapists: TherapistTimesheetDto[];
    date_range: {
      from: string;
      to: string;
      total_days: number;
    };
    summary: {
      total_therapists: number;
      total_hours: number;
      average_hours_per_therapist: number;
    };
    pagination: {
      page: number;
      limit: number;
      total: number;
      total_pages: number;
    };
  };
}

export class ExportTimesheetRequestDto {
  @IsString()
  tenant_id: string | number; // Chấp nhận cả UUID (char(36)) và integer

  @IsOptional()
  @IsString()
  therapist_filter?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsDateString()
  from: string;

  @IsDateString()
  to: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(12)
  @Type(() => Number)
  month?: number;

  @IsOptional()
  @IsNumber()
  @Min(1900)
  @Max(2100)
  @Type(() => Number)
  year?: number;

  @IsOptional()
  @IsEnum(['excel', 'csv', 'pdf'])
  format?: 'excel' | 'csv' | 'pdf' = 'excel';

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  user_ids?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  location_ids?: string[];

  @IsOptional()
  @IsEnum(['daily', 'weekly', 'monthly'])
  group_by?: 'daily' | 'weekly' | 'monthly' = 'daily';

  @IsOptional()
  @IsString()
  include_summary?: boolean = true;

  @IsOptional()
  @IsString()
  include_violations?: boolean = true;
}

export class ComprehensiveExportDto {
  @IsDateString()
  from: string;

  @IsDateString()
  to: string;

  @IsOptional()
  @IsString()
  therapist_filter?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  user_ids?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  location_ids?: string[];

  @IsOptional()
  @IsEnum(['excel', 'csv', 'pdf'])
  format?: 'excel' | 'csv' | 'pdf' = 'excel';

  @IsOptional()
  @IsString()
  include_employee_summary?: boolean = true;

  @IsOptional()
  @IsString()
  include_location_summary?: boolean = true;

  @IsOptional()
  @IsString()
  include_violations?: boolean = true;

  @IsOptional()
  @IsString()
  include_daily_details?: boolean = true;
}
