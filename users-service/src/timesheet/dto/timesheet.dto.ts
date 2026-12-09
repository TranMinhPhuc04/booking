import {
  IsString,
  IsNumber,
  IsOptional,
  IsEnum,
  IsDateString,
  IsUUID,
  Min,
  Max,
  ValidateNested,
  IsArray,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CheckinDto {
  @IsString()
  tenant_id: string | number; // Chấp nhận cả UUID (char(36)) và integer

  @IsUUID()
  location_id: string;

  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude: number;

  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude: number;

  @IsOptional()
  @IsString()
  device_name?: string;

  // These will be filled by the controller from JWT token
  user_id?: string;
  firstname?: string;
  lastname?: string;
  email?: string;
  total_hours?: number;
  user_agent?: string;
  source_ip?: string;
}

export class CheckoutDto {
  @IsString()
  tenant_id: string | number; // Chấp nhận cả UUID (char(36)) và integer

  @IsUUID()
  timesheet_id: string;

  @IsOptional()
  @IsUUID()
  location_id?: string; // Optional to support old API calls

  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude: number;

  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude: number;

  @IsOptional()
  @IsString()
  device_name?: string;

  // This will be filled by the controller from JWT token
  user_id?: string;
  email?: string;
  total_hours?: number;
}

export class TimesheetReportDto {
  @IsString()
  tenant_id: string | number; // Chấp nhận cả UUID (char(36)) và integer

  @IsDateString()
  from: string;

  @IsDateString()
  to: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  user_ids?: string[];

  @IsOptional()
  @IsArray()
  @IsUUID(undefined, { each: true })
  location_ids?: string[];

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
  limit?: number = 10;

  @IsOptional()
  @IsEnum(['daily', 'weekly', 'monthly'])
  group_by?: 'daily' | 'weekly' | 'monthly' = 'daily';

  @IsOptional()
  @IsEnum(['asc', 'desc'])
  sort_order?: 'asc' | 'desc' = 'desc';
}

export class UpdateTimesheetDto {
  @IsOptional()
  @IsDateString()
  checkin_at?: string;

  @IsOptional()
  @IsDateString()
  checkout_at?: string;

  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  checkin_lat?: number;

  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  checkin_lng?: number;

  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  checkout_lat?: number;

  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  checkout_lng?: number;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  tenant_id?: string | number; // Cho phép đổi tenant_id
}

export class TimesheetNoteDto {
  @IsEnum(['manual_correction', 'forgot_checkout', 'system_alert', 'manager_note'])
  note_type: 'manual_correction' | 'forgot_checkout' | 'system_alert' | 'manager_note';

  @IsString()
  content: string;

  // These will be filled by the controller
  created_by?: number;
  created_by_name?: string;
}

export class TimesheetHistoryDto {
  @IsString()
  tenant_id: string | number; // Chấp nhận cả UUID (char(36)) và integer

  @IsNumber()
  @Min(1)
  @Type(() => Number)
  page: number = 1;

  @IsNumber()
  @Min(1)
  @Max(100)
  @Type(() => Number)
  limit: number = 10;

  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;

  @IsOptional()
  @IsString()
  user_id?: string;
}

export class AnalyticsDto {
  @IsString()
  tenant_id: string | number; // Chấp nhận cả UUID (char(36)) và integer

  @IsDateString()
  from: string;

  @IsDateString()
  to: string;

  @IsOptional()
  @IsUUID()
  location_id?: string;
}

// Response DTOs
export class CheckinResponseDto {
  success: boolean;
  data: {
    timesheet_id: string;
    checkin_time: string;
    location_name: string;
    working_hours: number;
  };
  message: string;
}

export class CheckoutResponseDto {
  success: boolean;
  data: {
    checkout_time: string;
    working_hours: number;
    total_hours: number;
  };
  message: string;
}

export class TimesheetStatusResponseDto {
  success: boolean;
  data: {
    is_checked_in: boolean;
    current_timesheet?: {
      id: string;
      location_name: string;
      checkin_time: string;
      working_hours: number;
    };
  };
}

export class TimesheetRecordDto {
  id: string;
  user_id: string;
  user_name: string;
  location_id: string;
  location_name: string;
  checkin_at: string;
  checkout_at?: string;
  working_hours: number;
  checkin_lat: number;
  checkin_lng: number;
  checkout_lat?: number;
  checkout_lng?: number;
  device_name?: string;
  notes?: TimesheetNoteDto[];
}

export class TimesheetReportResponseDto {
  success: boolean;
  data: {
    records: TimesheetRecordDto[];
    summary: {
      total_hours: number;
      total_sessions: number;
      average_hours_per_day: number;
      incomplete_sessions: number;
    };
    pagination: {
      page: number;
      limit: number;
      total: number;
      total_pages: number;
    };
  };
}

export class LocationDto {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
  distance_from_user?: number; // in meters
}

export class AnalyticsResponseDto {
  success: boolean;
  data: {
    daily_stats: {
      date: string;
      total_hours: number;
      total_sessions: number;
      unique_therapists: number;
    }[];
    location_stats: {
      location_id: string;
      location_name: string;
      total_hours: number;
      total_sessions: number;
      average_hours_per_session: number;
    }[];
    employee_stats: {
      user_id: string;
      user_name: string;
      total_hours: number;
      total_sessions: number;
      average_hours_per_day: number;
    }[];
    alerts: {
      type: string;
      message: string;
      count: number;
    }[];
  };
}
