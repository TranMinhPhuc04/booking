  import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not, IsNull } from 'typeorm';
import { DataSource } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import * as https from 'https';
import * as XLSX from 'xlsx';
import * as crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import axios from 'axios';
import { TimesheetEntity } from './entities/timesheet.entity';
import { TimesheetHistoryEntity } from './entities/timesheet-history.entity';
import { TimesheetNotesEntity } from './entities/timesheet-notes.entity';
import { LocationsEntity } from './entities/locations.entity';
import {
  CheckinDto,
  CheckoutDto,
  TimesheetReportDto,
  UpdateTimesheetDto,
  TimesheetNoteDto,
  AnalyticsDto,
  TimesheetHistoryDto,
} from './dto/timesheet.dto';
import {
  TimesheetReportRequestDto,
  TimesheetReportResponseDto,
  TherapistTimesheetDto,
  DailyHoursDto,
  ExportTimesheetRequestDto,
} from './dto/timesheet-report.dto';

@Injectable()
export class TimesheetService {
  constructor(
    @InjectRepository(TimesheetEntity)
    private readonly timesheetRepo: Repository<TimesheetEntity>,
    @InjectRepository(TimesheetHistoryEntity)
    private readonly timesheetHistoryRepo: Repository<TimesheetHistoryEntity>,
    @InjectRepository(TimesheetNotesEntity)
    private readonly timesheetNotesRepo: Repository<TimesheetNotesEntity>,
    @InjectRepository(LocationsEntity)
    private readonly locationRepo: Repository<LocationsEntity>,
    private readonly dataSource: DataSource,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Check-in functionality
   */
  async checkin(checkinDto: CheckinDto) {
    const { tenant_id, user_id, location_id, latitude, longitude, device_name, user_agent, source_ip } = checkinDto as any;
    const tenantIdStr = (tenant_id as any)?.toString().trim();

    // Validate UUID format
    if (!this.validateUUID(user_id)) {
      throw new HttpException('Invalid user_id format', HttpStatus.BAD_REQUEST);
    }
    if (!this.validateUUID(location_id)) {
      throw new HttpException('Invalid location_id format', HttpStatus.BAD_REQUEST);
    }

    // Get user info from employee_profiles or admins table (be resilient if role_id column doesn't exist)
    let userInfo: any = null;
    let isFromAdmins = false; // Track if userInfo comes from admins table
    try {
    const employeeProfile = await this.dataSource.query(
        `SELECT * FROM employee_profiles 
       WHERE id = ? AND tenant_id = ? 
       LIMIT 1`,
      [user_id, tenantIdStr]
    );
      userInfo = employeeProfile[0] || null;
    } catch (_) {
      // Fallback: attempt a very generic select
      const employeeProfile = await this.dataSource.query(
        `SELECT * FROM employee_profiles 
         WHERE id = ? AND tenant_id = ? 
         LIMIT 1`,
        [user_id, tenantIdStr]
      );
      userInfo = employeeProfile[0] || null;
    }

    if (!userInfo) {
      try {
      const adminProfile = await this.dataSource.query(
          `SELECT * FROM admins 
         WHERE id = ? AND tenant_id = ? 
         LIMIT 1`,
        [user_id, tenantIdStr]
      );
        userInfo = adminProfile[0] || null;
        if (userInfo) {
          isFromAdmins = true;
        }
      } catch (_) {
        const adminProfile = await this.dataSource.query(
          `SELECT * FROM admins 
           WHERE id = ? AND tenant_id = ? 
           LIMIT 1`,
          [user_id, tenantIdStr]
        );
        userInfo = adminProfile[0] || null;
        if (userInfo) {
          isFromAdmins = true;
        }
      }
      
      // If still not found with tenant_id, try to find by user_id only (user may belong to multiple tenants)
      // This is to get name/email even when user checkin with different tenant (validated via tenant_user)
      if (!userInfo) {
        try {
          // Try employee_profiles first (any tenant)
          const employeeProfileAnyTenant = await this.dataSource.query(
            `SELECT * FROM employee_profiles 
             WHERE id = ? 
             LIMIT 1`,
            [user_id]
          );
          userInfo = employeeProfileAnyTenant[0] || null;
        } catch (_) {
          // Ignore error
        }
        
        // If still not found, try admins (any tenant)
        if (!userInfo) {
          try {
            const adminProfileAnyTenant = await this.dataSource.query(
              `SELECT * FROM admins 
               WHERE id = ? 
               LIMIT 1`,
              [user_id]
            );
            userInfo = adminProfileAnyTenant[0] || null;
            if (userInfo) {
              isFromAdmins = true;
            }
          } catch (_) {
            // Ignore error
          }
        }
      }
    }

    // Default values if user not found
    const firstname = (userInfo?.first_name || userInfo?.firstname || userInfo?.name || '').toString();
    const lastname = (userInfo?.last_name || userInfo?.lastname || '').toString();
    const email = userInfo?.email || checkinDto.email || null;
    
    console.log(`🔍 User info found:`, {
      user_id,
      isFromAdmins,
      hasUserInfo: !!userInfo,
      firstname_from_db: userInfo?.first_name || userInfo?.firstname || userInfo?.name,
      resolved_firstname: firstname,
      email_from_db: userInfo?.email,
      resolved_email: email
    });
    // Lấy role theo new_role_id (employee_profiles.new_role_id) và tra bảng roles_2
    const newRoleId = userInfo?.new_role_id || null; // UUID để tra bảng roles_2

    // Resolve role_name using roles_2 by new_role_id (không fallback roles cũ)
    let role_name: string | null = null;
    try {
      // Try to get from roles_2 using new_role_id (UUID)
      if (newRoleId) {
        const roleRow2 = await this.dataSource.query(`SELECT name FROM roles_2 WHERE id = ? LIMIT 1`, [newRoleId]);
        role_name = roleRow2?.[0]?.name || null;
      }
    } catch (_) {
      role_name = null;
    }

    // If user is from admins table and no role found, assign "admin"
    if (isFromAdmins && !role_name) {
      role_name = 'admin';
    }

    console.log(`🔍 Resolved role_name: ${role_name}`);
    console.log(`🔍 newRoleId: ${newRoleId}`);
    console.log(`🔍 isFromAdmins: ${isFromAdmins}`);

    // Validate location and GPS coordinates first - pass role_name for distance checking
    let locationInfo;
    try {
      locationInfo = await this.validateLocationAndGPS(tenantIdStr, location_id, latitude, longitude, user_id, role_name);
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: error.message,
        },
        HttpStatus.BAD_REQUEST,
      );
    }


    // Validate business hours - Chỉ kiểm tra cho role Therapist/Artist
    // Các role khác có thể check-in bình thường ngay cả khi ngày đó off
    let businessHoursValidation;
    let businessHoursWarning = null;
    
    // Kiểm tra role_name (case-insensitive) - hỗ trợ cả "Therapist/Artist" hoặc "therapist", "artist"
    const normalizedRole = role_name?.toLowerCase() || '';
    const isTherapistOrArtist = normalizedRole.includes('therapist') || normalizedRole.includes('artist');
    
    if (isTherapistOrArtist) {
      businessHoursValidation = await this.validateBusinessHours(locationInfo, undefined, role_name);
      if (businessHoursValidation.warning) {
        businessHoursWarning = businessHoursValidation.warning;
        console.warn(`Business hours warning: ${businessHoursValidation.warning}`);
      }
    } else {
      // Các role khác không cần kiểm tra business_hours
      businessHoursValidation = { isValid: true };
    }

    // Check-in logic implemented in code (no stored procedure)
    try {

      // Tìm timesheet của user + location (không giới hạn ngày) - lấy cái mới nhất hoặc ACTIVE
      const existingTimesheet = await this.timesheetRepo
        .createQueryBuilder('t')
        .where('BINARY t.user_id = BINARY :user_id', { user_id: user_id.trim() })
        .andWhere('t.tenant_id = :tenant_id', { tenant_id: tenantIdStr })
        .andWhere('BINARY t.location_id = BINARY :location_id', { location_id: location_id.trim() })
        .orderBy('t.created_at', 'DESC')
        .getOne();

      // Tạm thời dùng formatSystemTime để tính validationDateStr cho validation
      // Sau đó sẽ tính lại với timezone phù hợp khi lưu checkin
      const tempNowStr = this.formatSystemTime();
      const validationDateStr = tempNowStr.split(' ')[0]; // Get YYYY-MM-DD from "YYYY-MM-DD HH:mm:ss"

      // HARD RULE: Nếu còn session đang ACTIVE ở location khác thì không cho check-in mới
      // Nhưng chỉ block nếu session đó là hôm nay (cho phép checkin hôm sau nếu quên checkout hôm trước)
      const latestAnyLocation = await this.timesheetRepo
        .createQueryBuilder('t')
        .where('BINARY t.user_id = BINARY :user_id', { user_id: user_id.trim() })
        .andWhere('t.tenant_id = :tenant_id', { tenant_id: tenantIdStr })
        .orderBy('t.created_at', 'DESC')
        .getOne();
      
      if (latestAnyLocation && latestAnyLocation.id !== existingTimesheet?.id) {
        const checkinsAny = typeof (latestAnyLocation as any).checkin_at === 'string'
          ? JSON.parse((latestAnyLocation as any).checkin_at)
          : (latestAnyLocation as any).checkin_at || [];
        const checkoutsAny = typeof (latestAnyLocation as any).checkout_at === 'string'
          ? JSON.parse((latestAnyLocation as any).checkout_at)
          : (latestAnyLocation as any).checkout_at || [];
        const isActive = checkinsAny.length > checkoutsAny.length;
        const isDifferentLocation = (latestAnyLocation as any).location_id !== location_id.trim();
        
        if (isActive && isDifferentLocation) {
          // Get the date of the last checkin
          const lastCheckinTime = checkinsAny[checkinsAny.length - 1];
          const lastCheckinDateStr = lastCheckinTime.split(' ')[0]; // Get YYYY-MM-DD
          
          // Only block if the active session is from today
          if (lastCheckinDateStr === validationDateStr) {
            throw new HttpException(
              {
                success: false,
                message: 'You have an active session at another location today. Please check out before checking in at a new location.',
                current_session: {
                  id: latestAnyLocation.id,
                  location: (latestAnyLocation as any).location_name,
                  checkin_time: lastCheckinTime,
                  checkin_count: checkinsAny.length,
                  checkout_count: checkoutsAny.length,
                  status: 'ACTIVE'
                }
              },
              HttpStatus.BAD_REQUEST,
            );
          }
          // If active session is not from today, allow new checkin
        }
      }

      // RULE: Tại cùng location: phải checkout trước khi check-in lần tiếp theo
      // Nhưng chỉ block nếu lần checkin cuối cùng là hôm nay VÀ chưa có checkout tương ứng
      // Nếu quên checkout hôm trước, hôm sau vẫn checkin vào timesheet cũ (không tạo mới)
      if (existingTimesheet) {
        const existingCheckins = typeof (existingTimesheet as any).checkin_at === 'string' 
          ? JSON.parse((existingTimesheet as any).checkin_at) 
          : (existingTimesheet as any).checkin_at || [];
        const existingCheckouts = typeof (existingTimesheet as any).checkout_at === 'string' 
          ? JSON.parse((existingTimesheet as any).checkout_at) 
          : (existingTimesheet as any).checkout_at || [];
        
        // Chỉ block nếu có checkin chưa được checkout
        if (existingCheckins.length > existingCheckouts.length) {
          // Get the date of the last checkin
          const lastCheckinTime = existingCheckins[existingCheckins.length - 1];
          const lastCheckinDateStr = lastCheckinTime.split(' ')[0]; // Get YYYY-MM-DD
          
          // Chỉ block nếu checkin cuối cùng là hôm nay
          // Nếu checkin cuối cùng không phải hôm nay (quên checkout hôm trước) -> cho phép checkin vào timesheet cũ
          if (lastCheckinDateStr === validationDateStr) {
            // Kiểm tra xem checkout cuối cùng có sau checkin cuối cùng không
            // Nếu có checkout và checkout cuối cùng sau checkin cuối cùng -> đã checkout -> cho phép check-in lại
            if (existingCheckouts.length > 0) {
              const lastCheckoutTime = existingCheckouts[existingCheckouts.length - 1];
              const lastCheckoutDateStr = lastCheckoutTime.split(' ')[0];
              const lastCheckoutDateTime = new Date(lastCheckoutTime.replace(' ', 'T'));
              const lastCheckinDateTime = new Date(lastCheckinTime.replace(' ', 'T'));
              
              // Nếu checkout cuối cùng sau checkin cuối cùng -> đã checkout -> cho phép check-in lại
              if (lastCheckoutDateTime > lastCheckinDateTime) {
                // Cho phép check-in lại
              } else {
                // Checkin cuối cùng chưa được checkout -> block
                throw new HttpException(
                  {
                    success: false,
                    message: 'You have already checked in today. Please check out before checking in again.',
                    current_session: {
                      id: existingTimesheet.id,
                      checkin_time: lastCheckinTime,
                      location: (existingTimesheet as any).location_name,
                      status: 'ACTIVE',
                      checkin_count: existingCheckins.length,
                      checkout_count: existingCheckouts.length
                    }
                  },
                  HttpStatus.BAD_REQUEST,
                );
              }
            } else {
              // Không có checkout nào -> chưa checkout -> block
              throw new HttpException(
                {
                  success: false,
                  message: 'You have already checked in today. Please check out before checking in again.',
                  current_session: {
                    id: existingTimesheet.id,
                    checkin_time: lastCheckinTime,
                    location: (existingTimesheet as any).location_name,
                    status: 'ACTIVE',
                    checkin_count: existingCheckins.length,
                    checkout_count: existingCheckouts.length
                  }
                },
                HttpStatus.BAD_REQUEST,
              );
            }
          }
          // If last checkin was not today, cho phép checkin vào timesheet cũ (update vào mảng cũ)
        }
        // Nếu số checkin = số checkout (đã checkout hết), cho phép check-in lại
      }
      
      const locationName = (await this.dataSource.query('SELECT name FROM locations WHERE id = ? AND tenant_id = ? LIMIT 1', [location_id, tenantIdStr]))?.[0]?.name || null;

      // Xác định timezone dựa trên role
      // Therapist: dùng timezone từ location (nếu chưa có thì detect và lưu)
      // Các role khác: dùng timezone Việt Nam
      let checkinTimezone: string = 'Asia/Ho_Chi_Minh'; // Mặc định Việt Nam
      if (isTherapistOrArtist && locationInfo?.address) {
        // Therapist: lấy timezone từ location hoặc detect từ address và lưu
        const locationTimezone = await this.saveTimezoneToLocation(
          tenantIdStr,
          location_id,
          locationInfo.address
        );
        if (locationTimezone) {
          checkinTimezone = locationTimezone;
        }
      }

      // Lấy thời gian checkin theo timezone phù hợp
      const nowStr = this.formatLocalTime(undefined, checkinTimezone);

      let timesheetId: string;
      let checkinCount = 1;

      // Nếu đã có timesheet của user + location, update vào đó
      if (existingTimesheet) {
        timesheetId = existingTimesheet.id;
        
        // Get existing checkin data
        const existingCheckins = typeof (existingTimesheet as any).checkin_at === 'string' 
          ? JSON.parse((existingTimesheet as any).checkin_at) 
          : (existingTimesheet as any).checkin_at || [];
        
        const existingCheckinLats = typeof (existingTimesheet as any).checkin_lat === 'string' 
          ? JSON.parse((existingTimesheet as any).checkin_lat) 
          : (existingTimesheet as any).checkin_lat || [];
        
        const existingCheckinLngs = typeof (existingTimesheet as any).checkin_lng === 'string' 
          ? JSON.parse((existingTimesheet as any).checkin_lng) 
          : (existingTimesheet as any).checkin_lng || [];

        // Add new checkin to existing arrays
        const updatedCheckins = [...existingCheckins, nowStr];
        const updatedCheckinLats = [...existingCheckinLats, latitude];
        const updatedCheckinLngs = [...existingCheckinLngs, longitude];
        
        checkinCount = updatedCheckins.length;

        // Update existing timesheet
        const updatePayload: any = {
          checkin_at: updatedCheckins,
          checkin_lat: updatedCheckinLats,
          checkin_lng: updatedCheckinLngs,
          device_name: device_name || this.getDeviceName(user_agent),
          source_ip: source_ip || this.getSourceIP(),
          status: 'ACTIVE' as any,
        };
        // Bổ sung new_role_id nếu chưa có trên timesheet và có giá trị từ profile
        if (!(existingTimesheet as any).new_role_id && newRoleId) {
          updatePayload.new_role_id = newRoleId;
        }
        await this.timesheetRepo.update(timesheetId, updatePayload);
      } else {
        // Create new timesheet
        const insertId = crypto.randomUUID ? crypto.randomUUID() : undefined;
        timesheetId = insertId || (await this.dataSource.query('SELECT UUID() as id'))[0].id;
        
        await this.timesheetRepo.insert({
          id: timesheetId,
          tenant_id,
          user_id: user_id.trim(),
          firstname,
          lastname,
          // role_id: legacy column (optional) - omitted; prefer role_name/new_role_id
          role_name: role_name,
          new_role_id: newRoleId,
          location_id: location_id.trim(),
          location_name: locationName,
          checkin_at: [nowStr],
          checkin_lat: [latitude],
          checkin_lng: [longitude],
          device_name: device_name || this.getDeviceName(user_agent),
          source_ip: source_ip || this.getSourceIP(),
          email,
          total_hours: checkinDto.total_hours || null,
          timezone_offset: '+07:00',
          status: 'ACTIVE' as any,
        } as any);
      }

        return {
          success: true,
          message: `Check-in successful at ${locationName}. Check-in #${checkinCount} today.`,
          timesheet_id: timesheetId,
          checkin_time: nowStr,
          location_name: locationName,
          working_hours: 0,
          checkin_count: checkinCount,
          status: 'Checked in, not checked out',
          warning: businessHoursWarning,
          is_new_session: !existingTimesheet
        };
    } catch (error) {
      throw new HttpException(error.message || 'Check-in failed', HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Check-out functionality - Phải check-in trước, checkout sau
   */
  async checkout(checkoutDto: CheckoutDto) {
    const { tenant_id, timesheet_id, user_id, location_id, latitude, longitude, device_name } = checkoutDto as any;

    // Get timesheet to validate
    const timesheet = await this.timesheetRepo.findOne({
      where: { id: timesheet_id },
    });

    if (!timesheet) {
      throw new HttpException('Timesheet not found', HttpStatus.NOT_FOUND);
    }

    // Validate: Nếu location_id được cung cấp, phải khớp với location của timesheet
    if (location_id && timesheet.location_id.trim() !== location_id.trim()) {
      throw new HttpException(
        {
          success: false,
          message: 'Cannot checkout from different location. You must checkout from the same location you checked in.',
          error_code: 'LOCATION_MISMATCH',
          timesheet_location_id: timesheet.location_id,
          requested_location_id: location_id,
          timesheet_location_name: (timesheet as any).location_name
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    // Validate: Phải có check-in trước khi checkout
    const checkinAtArray = typeof timesheet.checkin_at === 'string' 
      ? JSON.parse(timesheet.checkin_at) 
      : timesheet.checkin_at || [];
    
    if (checkinAtArray.length === 0) {
      throw new HttpException(
        {
          success: false,
          message: 'Cannot check out. You have not checked in.',
          error_code: 'NO_CHECKIN_FOUND'
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    // Validate: Kiểm tra số lượng checkin vs checkout
    const checkoutAtArray = typeof timesheet.checkout_at === 'string' 
      ? JSON.parse(timesheet.checkout_at) 
      : timesheet.checkout_at || [];
    
    // Không thể checkout nếu số checkout >= số checkin
    // Logic này đủ để đảm bảo: phải có checkin trước khi checkout, và không thể checkout nhiều hơn số lần checkin
    if (checkoutAtArray.length >= checkinAtArray.length) {
      throw new HttpException(
        {
          success: false,
          message: 'You have already checked out. Please check in before checking out.',
          error_code: 'ALREADY_CHECKED_OUT',
          checkin_count: checkinAtArray.length,
          checkout_count: checkoutAtArray.length,
          last_checkout: checkoutAtArray[checkoutAtArray.length - 1]
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    // Validate location and GPS coordinates for checkout - pass role_name from timesheet for distance checking
    try {
      var locationInfo = await this.validateLocationAndGPS(tenant_id, timesheet.location_id, latitude, longitude, user_id, (timesheet as any).role_name);
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: error.message,
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    // Checkout logic implemented in code (no stored procedure)
    try {
      const updatedTimesheet = await this.timesheetRepo.findOne({ where: { id: timesheet_id } });
      if (!updatedTimesheet) throw new HttpException('Timesheet not found', HttpStatus.NOT_FOUND);

      // Xác định timezone dựa trên role
      // Therapist: dùng timezone từ location (nếu chưa có thì detect và lưu)
      // Các role khác: dùng timezone Việt Nam
      const roleName = (updatedTimesheet as any).role_name || '';
      const normalizedRole = roleName.toLowerCase();
      const isTherapistOrArtist = normalizedRole.includes('therapist') || normalizedRole.includes('artist');
      
      let checkoutTimezone: string = 'Asia/Ho_Chi_Minh'; // Mặc định Việt Nam
      if (isTherapistOrArtist && locationInfo?.address) {
        // Therapist: lấy timezone từ location hoặc detect từ address và lưu
        const locationTimezone = await this.saveTimezoneToLocation(
          tenant_id,
          timesheet.location_id,
          locationInfo.address
        );
        if (locationTimezone) {
          checkoutTimezone = locationTimezone;
        }
      }

      // Lấy thời gian checkout theo timezone phù hợp
      const nowStr = this.formatLocalTime(undefined, checkoutTimezone);
      
      // Get existing checkout data
      const existingCheckouts = updatedTimesheet.checkout_at ? (typeof updatedTimesheet.checkout_at === 'string' ? JSON.parse(updatedTimesheet.checkout_at) : updatedTimesheet.checkout_at) : [];
      const existingCheckoutLats = updatedTimesheet.checkout_lat ? (typeof updatedTimesheet.checkout_lat === 'string' ? JSON.parse(updatedTimesheet.checkout_lat) : updatedTimesheet.checkout_lat) : [];
      const existingCheckoutLngs = updatedTimesheet.checkout_lng ? (typeof updatedTimesheet.checkout_lng === 'string' ? JSON.parse(updatedTimesheet.checkout_lng) : updatedTimesheet.checkout_lng) : [];
      
      // Add new checkout to existing arrays
      const updatedCheckouts = [...existingCheckouts, nowStr];
      const updatedCheckoutLats = [...existingCheckoutLats, latitude];
      const updatedCheckoutLngs = [...existingCheckoutLngs, longitude];

      // Determine status based on checkin vs checkout count
      const checkinAtArray = typeof updatedTimesheet.checkin_at === 'string' ? JSON.parse(updatedTimesheet.checkin_at) : updatedTimesheet.checkin_at;
      const newStatus = updatedCheckouts.length >= checkinAtArray.length ? 'COMPLETED' : 'ACTIVE';

      await this.timesheetRepo.update(timesheet_id, {
        checkout_at: updatedCheckouts,
        checkout_lat: updatedCheckoutLats,
        checkout_lng: updatedCheckoutLngs,
        device_name: device_name || this.getDeviceName(),
        source_ip: this.getSourceIP(),
        status: newStatus as any,
      } as any);

      // Calculate total working hours from all sessions
      let totalWorkingHours = 0;
      for (let i = 0; i < Math.min(checkinAtArray.length, updatedCheckouts.length); i++) {
        const sessionHours = this.calculateWorkingHours(
          new Date(checkinAtArray[i]),
          new Date(updatedCheckouts[i])
        );
        totalWorkingHours += sessionHours;
      }

      await this.timesheetRepo.update(timesheet_id, { total_hours: totalWorkingHours } as any);

    return {
        success: true,
        message: `Check-out successful at ${updatedTimesheet.location_name}. Total working hours: ${totalWorkingHours}h.`,
        checkout_time: nowStr,
        working_hours: totalWorkingHours,
        total_hours: totalWorkingHours,
        location_name: updatedTimesheet.location_name,
        checkin_time: checkinAtArray[0],
        duration_minutes: Math.round(totalWorkingHours * 60),
        status: newStatus === 'COMPLETED' ? 'Work session completed' : 'Currently working',
        checkout_count: updatedCheckouts.length,
        checkin_count: checkinAtArray.length,
        remaining_sessions: checkinAtArray.length - updatedCheckouts.length
      };
    } catch (error) {
      throw new HttpException(error.message || 'Check-out failed', HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Get current status of user - Kiểm tra trạng thái check-in/checkout
   */
  async getCurrentStatus(tenant_id: string, user_id: string, location_id?: string) {
    console.log(`🔍 getCurrentStatus called: tenant_id=${tenant_id}, user_id=${user_id}, location_id=${location_id}`);
    const activeTimesheet = await this.getActiveTimesheet(tenant_id, user_id, location_id);
    
    console.log(`🔍 getActiveTimesheet result:`, activeTimesheet ? {
      id: activeTimesheet.id,
      location_id: activeTimesheet.location_id,
      checkin_at: activeTimesheet.checkin_at,
      created_at: activeTimesheet.created_at
    } : 'null');
    
    if (!activeTimesheet) {
      return {
        is_checked_in: false,
        can_checkin: true,
        can_checkout: false,
        current_timesheet: null,
        message: 'You have not checked in today',
        status: 'Not checked in',
        next_action: 'checkin'
      };
    }

    // Kiểm tra trạng thái chi tiết
    const checkinAtArray = typeof activeTimesheet.checkin_at === 'string' 
      ? JSON.parse(activeTimesheet.checkin_at) 
      : activeTimesheet.checkin_at || [];
    
    const checkoutAtArray = typeof activeTimesheet.checkout_at === 'string' 
      ? JSON.parse(activeTimesheet.checkout_at) 
      : activeTimesheet.checkout_at || [];

    const workingHours = this.calculateWorkingHours(
      new Date(checkinAtArray[0]),
      new Date(),
    );

    const latestCheckin = checkinAtArray[checkinAtArray.length - 1];

    // Xác định trạng thái và hành động tiếp theo
    let status, message, canCheckin, canCheckout, nextAction;

    // Kiểm tra số lượng checkin vs checkout
    if (checkinAtArray.length > checkoutAtArray.length) {
      // Đã check-in, chưa checkout (có thể checkout)
      status = 'Checked in, not checked out';
      message = `Checked in ${checkinAtArray.length} times at ${activeTimesheet.location_name}. Working ${workingHours}h.`;
      canCheckin = false;
      canCheckout = true;
      nextAction = 'checkout';
    } else if (checkinAtArray.length === checkoutAtArray.length && checkinAtArray.length > 0) {
      // Đã checkout hết (có thể check-in tiếp)
      status = 'Can check in again';
      message = `Completed ${checkoutAtArray.length} work sessions. Can check in again.`;
      canCheckin = true;
      canCheckout = false;
      nextAction = 'checkin';
    } else {
      // Chưa check-in
      status = 'Not checked in';
      message = 'You have not checked in today';
      canCheckin = true;
      canCheckout = false;
      nextAction = 'checkin';
    }

    return {
      is_checked_in: checkinAtArray.length > 0,
      can_checkin: canCheckin,
      can_checkout: canCheckout,
      current_timesheet: {
        id: activeTimesheet.id,
        location_name: activeTimesheet.location_name,
        checkin_time: latestCheckin,
        checkout_time: checkoutAtArray.length > 0 ? checkoutAtArray[checkoutAtArray.length - 1] : null,
        working_hours: workingHours,
        checkin_count: checkinAtArray.length,
        checkout_count: checkoutAtArray.length,
        status: activeTimesheet.status
      },
      message,
      status,
      next_action: nextAction
    };
  }

  /**
   * Get timesheet history
   */
  async getHistory(params: TimesheetHistoryDto) {
    const { tenant_id, user_id, page = 1, limit = 10, from, to } = params;
    
    // Validate tenant_id - chấp nhận cả integer và UUID (char(36))
    if (!tenant_id || (typeof tenant_id === 'string' && tenant_id.trim() === '')) {
      throw new HttpException('tenant_id is required', HttpStatus.BAD_REQUEST);
    }
    
    const query = this.timesheetRepo
      .createQueryBuilder('t')
      .where('t.tenant_id = :tenant_id', { tenant_id });

    if (user_id) {
      query.andWhere('t.user_id = :user_id', { user_id });
    }

    if (from) {
      query.andWhere('JSON_EXTRACT(t.checkin_at, "$[0]") >= :from', { from });
    }
    if (to) {
      query.andWhere('JSON_EXTRACT(t.checkin_at, "$[0]") <= :to', { to });
    }

    const [records, total] = await query
      .orderBy('t.checkin_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    // Calculate working hours for each record
    const recordsWithHours = records.map(record => {
      const checkinAtArray = typeof record.checkin_at === 'string' ? JSON.parse(record.checkin_at) : record.checkin_at;
      const checkoutAtArray = record.checkout_at ? (typeof record.checkout_at === 'string' ? JSON.parse(record.checkout_at) : record.checkout_at) : [];
      return {
      ...record,
        working_hours: this.calculateWorkingHours(
          new Date(checkinAtArray[0]), 
          checkoutAtArray.length > 0 ? new Date(checkoutAtArray[0]) : null
        ),
      };
    });

    return {
      records: recordsWithHours,
      pagination: {
        page,
        limit,
        total,
        total_pages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Auto-geocode location address and save to database
   */
  async autoGeocodeLocation(tenant_id: string, location_id: string): Promise<{latitude: number, longitude: number}> {
    try {
      // Get location address from database - check both JSON address and lat/long columns
      let result;
      let columnLat = null;
      let columnLng = null;
      
      try {
        // Try query with lat/long columns
        result = await this.dataSource.query(`
          SELECT 
            l.id,
            l.name,
            l.address,
            l.lat as column_lat,
            l.long as column_lng,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.street')) as street,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.city')) as city,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.district')) as district,
            COALESCE(JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.province')), JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.state'))) as province,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.country')) as country,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.latitude')) + 0 as location_lat,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.longitude')) + 0 as location_lng
          FROM locations l
          WHERE BINARY l.id = BINARY ? 
            AND l.tenant_id = ?
          LIMIT 1
        `, [location_id, tenant_id]);
        
        columnLat = result[0]?.column_lat;
        columnLng = result[0]?.column_lng;
      } catch (columnError) {
        // Fallback if lat/long columns don't exist
        console.log('Note: lat/long columns not found, using JSON address only');
        result = await this.dataSource.query(`
          SELECT 
            l.id,
            l.name,
            l.address,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.street')) as street,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.city')) as city,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.district')) as district,
            COALESCE(JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.province')), JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.state'))) as province,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.country')) as country,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.latitude')) + 0 as location_lat,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.longitude')) + 0 as location_lng
          FROM locations l
          WHERE BINARY l.id = BINARY ? 
            AND l.tenant_id = ?
          LIMIT 1
        `, [location_id, tenant_id]);
      }

      if (!result || result.length === 0) {
        throw new HttpException('Location not found', HttpStatus.NOT_FOUND);
      }

      const location = result[0];
      
      // Check if already has coordinates - check both JSON address and column lat/long
      const hasCoordinatesInJson = location.location_lat && location.location_lng && 
          location.location_lat !== 0 && location.location_lng !== 0;
      const hasCoordinatesInColumn = columnLat && columnLng && 
          columnLat !== 0 && columnLng !== 0;
      
      if (hasCoordinatesInJson) {
        console.log(`📍 Location already has coordinates in JSON: ${location.location_lat}, ${location.location_lng}`);
        return {
          latitude: location.location_lat,
          longitude: location.location_lng
        };
      }
      
      if (hasCoordinatesInColumn) {
        console.log(`📍 Location already has coordinates in columns: ${columnLat}, ${columnLng}`);
        // Also save to JSON for consistency
        await this.dataSource.query(`
          UPDATE locations 
          SET address = JSON_SET(
            COALESCE(address, '{}'), 
            '$.latitude', ?,
            '$.longitude', ?,
            '$.radius_m', COALESCE(JSON_EXTRACT(address, '$.radius_m') + 0, 100)
          )
          WHERE BINARY id = BINARY ? AND tenant_id = ?
        `, [columnLat, columnLng, location_id, tenant_id]);
        
        return {
          latitude: columnLat,
          longitude: columnLng
        };
      }

      // Build address string for geocoding with improved accuracy
      // Remove duplicates and optimize address structure
      let fullAddress = '';
      
      // Clean and normalize address parts
      const street = (location.street || '').trim();
      const district = (location.district || '').trim();
      const city = (location.city || '').trim();
      const province = (location.province || '').trim();
      const country = (location.country || 'Việt Nam').trim();
      
      // Check if street already contains full address
      if (street && (street.includes(province) || street.includes(city))) {
        // Street already contains full address, use as-is but add country if missing
        fullAddress = street;
        if (!street.includes(country)) {
          fullAddress += ', ' + country;
        }
      } else {
        // Build optimized address: street + district + city (remove province if duplicate with city)
        const addressParts = [];
        if (street) addressParts.push(street);
        if (district) addressParts.push(district);
        
        // Smart city/province handling - avoid duplicates
        if (city) {
          // If city already contains province name, don't add province separately
          if (province && !city.includes(province) && province !== city) {
            addressParts.push(city);
            addressParts.push(province);
          } else {
            addressParts.push(city);
          }
        } else if (province) {
          addressParts.push(province);
        }
        
        if (country) addressParts.push(country);
        fullAddress = addressParts.join(', ');
      }
      
      console.log('📍 Address parts:', { street, district, city, province, country });
      console.log(`📍 Auto-geocoding location address: ${fullAddress}`);

      // Geocode the address
      const coordinates = await this.getCoordinatesFromAddress(fullAddress);
      
      // Save coordinates to database - both JSON address and lat/long columns if they exist
      try {
        // Update JSON address
        await this.dataSource.query(`
          UPDATE locations 
          SET address = JSON_SET(
            COALESCE(address, '{}'), 
            '$.latitude', ?,
            '$.longitude', ?,
            '$.radius_m', COALESCE(JSON_EXTRACT(address, '$.radius_m') + 0, 100)
          )
          WHERE BINARY id = BINARY ? AND tenant_id = ?
        `, [coordinates.latitude, coordinates.longitude, location_id, tenant_id]);
        
        // Try to update lat/long columns if they exist (may not exist in all schemas)
        try {
          await this.dataSource.query(`
            UPDATE locations 
            SET lat = ?, \`long\` = ?
            WHERE BINARY id = BINARY ? AND tenant_id = ?
          `, [coordinates.latitude, coordinates.longitude, location_id, tenant_id]);
        } catch (columnError) {
          // Ignore if columns don't exist (different schema versions)
          console.log('Note: lat/long columns may not exist in this schema, using JSON address only');
        }
        
        console.log(`✅ Saved coordinates to database: ${coordinates.latitude}, ${coordinates.longitude}`);
      } catch (updateError) {
        console.error('Failed to save coordinates:', updateError);
        // Still return coordinates even if save failed
      }
      
      return coordinates;
      
    } catch (error) {
      console.error('Auto-geocoding failed:', error);
      throw new HttpException(
        `Failed to auto-geocode location: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Auto-detect location from IP address (No GPS required)
   */
  async getLocationFromIP(ipAddress: string): Promise<{
    latitude: number;
    longitude: number;
    country: string;
    city: string;
    region: string;
  }> {
    try {
      // Method 1: ipapi.co (FREE - 1000 requests/day)
      try {
        const response = await axios.get(`https://ipapi.co/${ipAddress}/json/`, {
          timeout: 5000
        });

        if (response.data && response.data.latitude && response.data.longitude) {
          return {
            latitude: parseFloat(response.data.latitude),
            longitude: parseFloat(response.data.longitude),
            country: response.data.country_name || 'Unknown',
            city: response.data.city || 'Unknown',
            region: response.data.region || 'Unknown'
          };
        }
      } catch (error) {
        console.log('ipapi.co failed, trying next service...');
      }

      // Method 2: ip-api.com (FREE - 1000 requests/minute)
      try {
        const response = await axios.get(`http://ip-api.com/json/${ipAddress}`, {
          timeout: 5000
        });

        if (response.data && response.data.status === 'success') {
          return {
            latitude: parseFloat(response.data.lat),
            longitude: parseFloat(response.data.lon),
            country: response.data.country || 'Unknown',
            city: response.data.city || 'Unknown',
            region: response.data.regionName || 'Unknown'
          };
        }
      } catch (error) {
        console.log('ip-api.com failed, trying next service...');
      }

      // Method 3: ipinfo.io (FREE - 50,000 requests/month)
      try {
        const response = await axios.get(`https://ipinfo.io/${ipAddress}/json`, {
          timeout: 5000
        });

        if (response.data && response.data.loc) {
          const [latitude, longitude] = response.data.loc.split(',').map(parseFloat);
          return {
            latitude,
            longitude,
            country: response.data.country || 'Unknown',
            city: response.data.city || 'Unknown',
            region: response.data.region || 'Unknown'
          };
        }
      } catch (error) {
        console.log('ipinfo.io failed, trying next service...');
      }

      // Method 4: ipgeolocation.io (FREE - 1000 requests/month)
      try {
        const response = await axios.get(`https://api.ipgeolocation.io/ipgeo?apiKey=${process.env.IPGEOLOCATION_API_KEY || 'demo'}&ip=${ipAddress}`, {
          timeout: 5000
        });

        if (response.data && response.data.latitude && response.data.longitude) {
          return {
            latitude: parseFloat(response.data.latitude),
            longitude: parseFloat(response.data.longitude),
            country: response.data.country_name || 'Unknown',
            city: response.data.city || 'Unknown',
            region: response.data.state_prov || 'Unknown'
          };
        }
      } catch (error) {
        console.log('ipgeolocation.io failed, using fallback...');
      }

      // Fallback: Default to Ho Chi Minh City, Vietnam
      console.log('All IP geolocation services failed, using fallback location');
      return {
        latitude: 10.7769,
        longitude: 106.7009,
        country: 'Vietnam',
        city: 'Ho Chi Minh City',
        region: 'Ho Chi Minh'
      };

    } catch (error) {
      console.error('IP geolocation failed:', error);
      // Fallback to default location
      return {
        latitude: 10.7769,
        longitude: 106.7009,
        country: 'Vietnam',
        city: 'Ho Chi Minh City',
        region: 'Ho Chi Minh'
      };
    }
  }

  /**
   * SECURITY: Validate GPS coordinates to prevent fake location
   */
  private validateGPSCoordinates(latitude: number, longitude: number): void {
    // Check if coordinates are valid numbers
    if (isNaN(latitude) || isNaN(longitude)) {
      throw new HttpException(
        'Invalid GPS coordinates. Please enable location services.',
        HttpStatus.BAD_REQUEST
      );
    }

    // Check if coordinates are within valid global bounds
    // Latitude: -90 to 90, Longitude: -180 to 180
    if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
      throw new HttpException(
        'Invalid GPS coordinates. Please check your location.',
        HttpStatus.BAD_REQUEST
      );
    }

    // Check if coordinates are not default/zero values
    if (latitude === 0 && longitude === 0) {
      throw new HttpException(
        'Invalid GPS coordinates. Please get your real location.',
        HttpStatus.BAD_REQUEST
      );
    }

    // Relaxed precision check - accept coordinates with at least 2 decimal places
    const latDecimal = latitude.toString().split('.')[1]?.length || 0;
    const lngDecimal = longitude.toString().split('.')[1]?.length || 0;
    
    if (latDecimal < 2 || lngDecimal < 2) {
      throw new HttpException(
        'GPS coordinates seem inaccurate. Please get a more precise location.',
        HttpStatus.BAD_REQUEST
      );
    }

    // Check for coordinates that are too round (suspicious) - but allow some tolerance
    if (latitude % 0.01 === 0 && longitude % 0.01 === 0) {
      throw new HttpException(
        'GPS coordinates appear to be fake. Please use real location services.',
        HttpStatus.BAD_REQUEST
      );
    }
  }

  /**
   * Get location details by ID
   */
  async getLocationDetails(locationId: string, tenantId: number) {
    const result = await this.dataSource.query(`
      SELECT 
        l.id,
        l.name,
        l.status,
        l.business_hours,
        l.tenant_id,
        l.address as full_address,
        JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.street')) as street,
        JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.city')) as city,
        JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.district')) as district,
        COALESCE(JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.province')), JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.state'))) as province,
        JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.country')) as country,
        JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.latitude')) + 0 as latitude,
        JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.longitude')) + 0 as longitude,
        COALESCE(JSON_EXTRACT(l.address, '$.radius_m') + 0, 100) as radius_meters
      FROM locations l
      WHERE l.id = ? COLLATE utf8mb4_unicode_ci 
        AND l.tenant_id = ?
        AND l.status = 'ACTIVE'
      LIMIT 1
    `, [locationId, tenantId]);

    if (!result || result.length === 0) {
      throw new HttpException('Location not found or access denied', HttpStatus.NOT_FOUND);
    }

    const location = result[0];
    const fullAddress = [
      location.street,
      location.district,
      location.city,
      location.province,
      location.country
    ].filter(Boolean).join(', ');
      
      return {
        id: location.id,
        name: location.name,
      status: location.status,
      business_hours: location.business_hours,
      tenant_id: location.tenant_id,
      address: {
        full: fullAddress,
        street: location.street,
        district: location.district,
        city: location.city,
        province: location.province,
        country: location.country
      },
      coordinates: {
        latitude: location.latitude || 0,
        longitude: location.longitude || 0
      },
      radius_meters: location.radius_meters || 100
    };
  }

  /**
   * Get available locations for check-in with full address information
   */
  async getAvailableLocations(user_id: string, tenant_id?: string | number, user_role?: string) {
    // Build query with full address information
    let query = `
      SELECT 
        l.id,
        l.name,
        l.status,
        l.business_hours,
        l.tenant_id,
        l.address as full_address,
        JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.street')) as street,
        JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.city')) as city,
        JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.district')) as district,
        COALESCE(JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.province')), JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.state'))) as province,
        JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.country')) as country,
        JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.latitude')) + 0 as latitude,
        JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.longitude')) + 0 as longitude,
        COALESCE(JSON_EXTRACT(l.address, '$.radius_m') + 0, 100) as radius_meters
      FROM locations l
      WHERE l.status = 'ACTIVE'
    `;

    const params = [];
    if (tenant_id) {
      query += ` AND l.tenant_id = ?`;
      params.push(tenant_id);
    }

    query += ` ORDER BY l.name ASC`;

    const locations = await this.dataSource.query(query, params);

    // Format locations with full address information
    const locationsWithAddress = locations.map(location => {
      const fullAddress = [
        location.street,
        location.district,
        location.city,
        location.province,
        location.country
      ].filter(Boolean).join(', ');
      
      return {
        id: location.id,
        name: location.name,
        status: location.status,
        business_hours: location.business_hours,
        tenant_id: location.tenant_id,
        address: {
          full: fullAddress,
          street: location.street,
          district: location.district,
          city: location.city,
          province: location.province,
          country: location.country
        },
        coordinates: {
          latitude: location.latitude || 0,
          longitude: location.longitude || 0
        },
        radius_meters: location.radius_meters || 100
      };
    });

    return locationsWithAddress;
  }

  /**
   * Get timesheet reports for UI table format
   */
  async getTimesheetReport(params: TimesheetReportRequestDto): Promise<TimesheetReportResponseDto> {
    const {
      tenant_id,
      therapist_filter,
      location,
      from,
      to,
      page = 1,
      limit = 20,
      sort_by = 'username',
      sort_order = 'asc',
    } = params;

    // Validate tenant_id - chấp nhận cả integer và UUID (char(36))
    if (!tenant_id || (typeof tenant_id === 'string' && tenant_id.trim() === '')) {
      throw new HttpException('tenant_id is required', HttpStatus.BAD_REQUEST);
    }

    // Calculate date range
    const startDate = new Date(from);
    const endDate = new Date(to);
    const totalDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    // Build query for therapists - filter by tenant_id
    let therapistQuery = this.dataSource
      .createQueryBuilder()
      .select([
        'u.id as user_id',
        'u.username',
        'u.firstName as firstname',
        'u.lastName as lastname',
        'u.email',
          'COALESCE(r2.name, r.name) as role',
        'l.name as location'
      ])
      .from('employee_profiles', 'ep')
      .leftJoin('users', 'u', 'BINARY u.id = BINARY ep.id')
      .leftJoin('roles_2', 'r2', 'BINARY r2.id = BINARY ep.new_role_id')
      .leftJoin('roles', 'r', 'r.id = u.role_id')
      .leftJoin('locations', 'l', 'BINARY l.id = BINARY u.location_id AND l.tenant_id = ep.tenant_id')
      .where('ep.tenant_id = :tenant_id', { tenant_id })
      .andWhere('(ep.new_role_id IS NOT NULL OR u.role_id IS NOT NULL)');

    // Apply filters
    if (therapist_filter && therapist_filter !== 'All therapist') {
      therapistQuery.andWhere('(u.username LIKE :filter OR u.firstName LIKE :filter OR u.lastName LIKE :filter)', {
        filter: `%${therapist_filter}%`
      });
    }

    if (location) {
      therapistQuery.andWhere('l.name = :location', { location });
    }

    // Get therapists with pagination
    const [therapists, total] = await therapistQuery
      .orderBy(`u.${sort_by}`, sort_order.toUpperCase() as 'ASC' | 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    // Get timesheet data for each therapist
    const therapistTimesheets: TherapistTimesheetDto[] = [];

    for (let i = 0; i < therapists.length; i++) {
      const therapist = therapists[i];
      const no = (page - 1) * limit + i + 1;

      // Get timesheet data for date range - validate tenant_id
      const timesheetData = await this.dataSource.query(`
        SELECT 
          DATE(JSON_EXTRACT(checkin_at, "$[0]")) as work_date,
          TIME(JSON_EXTRACT(checkin_at, "$[0]")) as checkin_time,
          CASE 
            WHEN JSON_EXTRACT(checkout_at, "$[0]") IS NOT NULL 
            THEN TIME(JSON_EXTRACT(checkout_at, "$[0]"))
            ELSE NULL
          END as checkout_time,
          CASE 
            WHEN JSON_EXTRACT(checkout_at, "$[0]") IS NOT NULL 
            THEN TIMESTAMPDIFF(MINUTE, JSON_EXTRACT(checkin_at, "$[0]"), JSON_EXTRACT(checkout_at, "$[0]")) / 60.0 
            ELSE TIMESTAMPDIFF(MINUTE, JSON_EXTRACT(checkin_at, "$[0]"), NOW()) / 60.0 
          END as hours_worked
        FROM timesheet 
        WHERE user_id = ? 
          AND tenant_id = ?
          AND JSON_EXTRACT(checkin_at, "$[0]") BETWEEN ? AND ?
        ORDER BY JSON_EXTRACT(checkin_at, "$[0]")
      `, [therapist.user_id, tenant_id, from, to]);

      // Create daily hours array
      const dailyHours: DailyHoursDto[] = [];
      let totalHours = 0;

      // Generate all days in range
      for (let d = 0; d < totalDays; d++) {
        const currentDate = new Date(startDate);
        currentDate.setDate(startDate.getDate() + d);
        const dateStr = currentDate.toISOString().split('T')[0];

        // Find timesheet data for this date
        const dayData = timesheetData.find(t => t.work_date === dateStr);

        if (dayData) {
          dailyHours.push({
            date: dateStr,
            checkin_time: dayData.checkin_time,
            checkout_time: dayData.checkout_time,
            total_hours: Math.round(dayData.hours_worked * 4) / 4, // Round to 0.25 hours
            status: dayData.checkout_time ? 'working' : 'partial'
          });
          totalHours += dayData.hours_worked;
        } else {
          dailyHours.push({
            date: dateStr,
            status: 'off'
          });
        }
      }

      therapistTimesheets.push({
        no,
        username: therapist.username,
        name: `${therapist.firstname} ${therapist.lastname}`,
        email: therapist.email,
        role: therapist.role || 'New tag',
        location: therapist.location || 'N/A',
        total_hours: Math.round(totalHours * 4) / 4,
        daily_hours: dailyHours
      });
    }

    // Calculate summary
    const totalHours = therapistTimesheets.reduce((sum, t) => sum + t.total_hours, 0);
    const averageHours = therapistTimesheets.length > 0 ? totalHours / therapistTimesheets.length : 0;

    return {
      success: true,
      data: {
        therapists: therapistTimesheets,
        date_range: {
          from,
          to,
          total_days: totalDays
        },
        summary: {
          total_therapists: total,
          total_hours: Math.round(totalHours * 4) / 4,
          average_hours_per_therapist: Math.round(averageHours * 4) / 4
        },
        pagination: {
          page,
          limit,
          total,
          total_pages: Math.ceil(total / limit)
        }
      }
    };
  }

  /**
   * Get timesheet reports (legacy method)
   */
  async getReports(params: TimesheetReportDto) {
    const {
      tenant_id,
      from,
      to,
      user_ids,
      location_ids,
      page = 1,
      limit = 10,
      group_by = 'daily',
    } = params;

    // Validate tenant_id - chấp nhận cả integer và UUID (char(36))
    if (!tenant_id || (typeof tenant_id === 'string' && tenant_id.trim() === '')) {
      throw new HttpException('tenant_id is required', HttpStatus.BAD_REQUEST);
    }

    // Validate location_ids belong to tenant_id
    if (location_ids && location_ids.length > 0) {
      const locationCheck = await this.dataSource.query(`
        SELECT id FROM locations 
        WHERE id IN (${location_ids.map(() => '?').join(',')}) 
          AND tenant_id = ?
      `, [...location_ids, tenant_id]);
      
      if (locationCheck.length !== location_ids.length) {
        throw new HttpException('One or more location_ids do not belong to this tenant', HttpStatus.FORBIDDEN);
      }
    }

    let query = this.timesheetRepo
      .createQueryBuilder('t')
      .where('t.tenant_id = :tenant_id', { tenant_id })
      .andWhere('JSON_EXTRACT(t.checkin_at, "$[0]") BETWEEN :from AND :to', { from, to });

    if (user_ids && user_ids.length > 0) {
      query.andWhere('t.user_id IN (:...user_ids)', { user_ids });
    }

    if (location_ids && location_ids.length > 0) {
      query.andWhere('t.location_id IN (:...location_ids)', { location_ids });
    }

    const [records, total] = await query
      .orderBy('JSON_EXTRACT(t.checkin_at, "$[0]")', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    // Calculate summary statistics
    const totalHours = records.reduce((sum, record) => {
      const checkinAtArray = typeof record.checkin_at === 'string' ? JSON.parse(record.checkin_at) : record.checkin_at;
      const checkoutAtArray = record.checkout_at ? (typeof record.checkout_at === 'string' ? JSON.parse(record.checkout_at) : record.checkout_at) : [];
      return sum + this.calculateWorkingHours(
        new Date(checkinAtArray[0]), 
        checkoutAtArray.length > 0 ? new Date(checkoutAtArray[0]) : null
      );
    }, 0);

    const incompleteSessions = records.filter(record => !record.checkout_at).length;

    const recordsWithHours = records.map(record => {
      const checkinAtArray = typeof record.checkin_at === 'string' ? JSON.parse(record.checkin_at) : record.checkin_at;
      const checkoutAtArray = record.checkout_at ? (typeof record.checkout_at === 'string' ? JSON.parse(record.checkout_at) : record.checkout_at) : [];
      return {
      ...record,
        working_hours: this.calculateWorkingHours(
          new Date(checkinAtArray[0]), 
          checkoutAtArray.length > 0 ? new Date(checkoutAtArray[0]) : null
        ),
      };
    });

    return {
      records: recordsWithHours,
      summary: {
        total_hours: Math.round(totalHours * 100) / 100,
        total_sessions: records.length,
        average_hours_per_day: records.length > 0 ? Math.round((totalHours / records.length) * 100) / 100 : 0,
        incomplete_sessions: incompleteSessions,
      },
      pagination: {
        page,
        limit,
        total,
        total_pages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Export timesheet report for UI table format
   */
  async exportTimesheetReport(params: ExportTimesheetRequestDto): Promise<Buffer> {
    // Tính from/to theo month/year nếu được truyền vào
    let effectiveFrom = params.from;
    let effectiveTo = params.to;
    if (params.month) {
      const y = params.year || new Date().getFullYear();
      const m = params.month;
      const lastDay = new Date(y, m, 0).getDate();
      effectiveFrom = `${y}-${m.toString().padStart(2, '0')}-01`;
      effectiveTo = `${y}-${m.toString().padStart(2, '0')}-${lastDay.toString().padStart(2, '0')}`;
    }

    // Get timesheet report data
    const reportData = await this.getTimesheetReport({
      tenant_id: params.tenant_id,
      therapist_filter: params.therapist_filter,
      location: params.location,
      from: effectiveFrom,
      to: effectiveTo,
      page: 1,
      limit: 10000, // Get all records for export
    });

    if (params.format === 'csv') {
      return this.exportToCSV(reportData);
    } else if (params.format === 'pdf') {
      return this.exportToPDF(reportData);
    } else {
      return this.exportToExcelTable(reportData);
    }
  }

  /**
   * Export timesheet report to Excel (legacy method)
   */
  async exportToExcel(params: TimesheetReportDto): Promise<Buffer> {
    // Get all records without pagination for export
    const exportParams = { ...params, limit: 10000 };
    const reportData = await this.getReports(exportParams);

    // Prepare data for Excel
    const excelData = reportData.records.map(record => {
      const checkinAtArray = typeof record.checkin_at === 'string' ? JSON.parse(record.checkin_at) : record.checkin_at;
      const checkoutAtArray = record.checkout_at ? (typeof record.checkout_at === 'string' ? JSON.parse(record.checkout_at) : record.checkout_at) : [];
      return {
        'Date': new Date(checkinAtArray[0]).toLocaleDateString(),
        'Employee ID': record.user_id,
      'Employee Name': `${record.firstname} ${record.lastname}`,
      'Location': record.location_name,
        'Check-in Time': new Date(checkinAtArray[0]).toLocaleTimeString(),
        'Check-out Time': checkoutAtArray.length > 0 ? new Date(checkoutAtArray[0]).toLocaleTimeString() : 'Not checked out',
      'Working Hours': record.working_hours,
        'Status': checkoutAtArray.length > 0 ? 'Completed' : 'Active',
      };
    });

    // Create workbook and worksheet
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(excelData);

    // Set column widths
    const columnWidths = [
      { wch: 12 }, // Date
      { wch: 15 }, // Employee ID
      { wch: 20 }, // Employee Name
      { wch: 20 }, // Location
      { wch: 15 }, // Check-in Time
      { wch: 15 }, // Check-out Time
      { wch: 15 }, // Working Hours
      { wch: 12 }, // Status
    ];
    worksheet['!cols'] = columnWidths;

    // Add summary sheet
    const summaryData = [
      ['Timesheet Report Summary'],
      [''],
      ['Total Records:', reportData.records.length],
      ['Total Working Hours:', reportData.summary.total_hours],
      ['Average Hours per Session:', reportData.summary.average_hours_per_day],
      ['Incomplete Sessions:', reportData.summary.incomplete_sessions],
      [''],
      ['Report Generated:', new Date().toLocaleString()],
    ];

    const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
    summarySheet['!cols'] = [{ wch: 25 }, { wch: 20 }];

    // Add sheets to workbook
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Timesheet Data');
    XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary');

    // Convert to buffer
    const excelBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    
    return excelBuffer;
  }

  /**
   * Export to Excel format for UI table
   */
  private async exportToExcelTable(reportData: TimesheetReportResponseDto): Promise<Buffer> {
    const workbook = XLSX.utils.book_new();
    
    // Prepare data for Excel
    const excelData = [];
    
    // Add header row
    const headerRow = [
      'No.',
      'Username',
      'Name',
      'Email',
      'Role',
      'Location',
      'Total Hours'
    ];
    
    // Add date columns
    for (let i = 0; i < reportData.data.date_range.total_days; i++) {
      const date = new Date(reportData.data.date_range.from);
      date.setDate(date.getDate() + i);
      headerRow.push(date.toLocaleDateString());
    }
    
    excelData.push(headerRow);
    
    // Add data rows
    reportData.data.therapists.forEach(therapist => {
      const row = [
        therapist.no,
        therapist.username,
        therapist.name,
        therapist.email,
        therapist.role,
        therapist.location,
        therapist.total_hours
      ];
      
      // Add daily hours
      therapist.daily_hours.forEach(day => {
        if (day.status === 'off') {
          row.push('OFF');
        } else if (day.status === 'working') {
          row.push(`${day.checkin_time} - ${day.checkout_time}`);
        } else if (day.status === 'partial') {
          row.push(`${day.checkin_time} - (Active)`);
        }
      });
      
      excelData.push(row);
    });
    
    // Create worksheet
    const worksheet = XLSX.utils.aoa_to_sheet(excelData);
    
    // Set column widths
    const columnWidths = [
      { wch: 5 },   // No.
      { wch: 15 },  // Username
      { wch: 20 },  // Name
      { wch: 25 },  // Email
      { wch: 15 },  // Role
      { wch: 20 },  // Location
      { wch: 12 },  // Total Hours
    ];
    
    // Add widths for date columns
    for (let i = 0; i < reportData.data.date_range.total_days; i++) {
      columnWidths.push({ wch: 15 });
    }
    
    worksheet['!cols'] = columnWidths;
    
    // Add summary sheet
    const summaryData = [
      ['Timesheet Report Summary'],
      [''],
      ['Date Range:', `${reportData.data.date_range.from} to ${reportData.data.date_range.to}`],
      ['Total Therapists:', reportData.data.summary.total_therapists],
      ['Total Hours:', reportData.data.summary.total_hours],
      ['Average Hours per Therapist:', reportData.data.summary.average_hours_per_therapist],
      [''],
      ['Report Generated:', new Date().toLocaleString()],
    ];
    
    const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
    summarySheet['!cols'] = [{ wch: 25 }, { wch: 20 }];
    
    // Add sheets to workbook
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Timesheet Data');
    XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary');
    
    // Convert to buffer
    return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  }

  /**
   * Export to CSV format
   */
  private async exportToCSV(reportData: TimesheetReportResponseDto): Promise<Buffer> {
    const csvRows = [];
    
    // Add header row
    const headerRow = [
      'No.',
      'Username',
      'Name',
      'Email',
      'Role',
      'Location',
      'Total Hours'
    ];
    
    // Add date columns
    for (let i = 0; i < reportData.data.date_range.total_days; i++) {
      const date = new Date(reportData.data.date_range.from);
      date.setDate(date.getDate() + i);
      headerRow.push(date.toLocaleDateString());
    }
    
    csvRows.push(headerRow.join(','));
    
    // Add data rows
    reportData.data.therapists.forEach(therapist => {
      const row = [
        therapist.no,
        `"${therapist.username}"`,
        `"${therapist.name}"`,
        `"${therapist.email}"`,
        `"${therapist.role}"`,
        `"${therapist.location}"`,
        therapist.total_hours
      ];
      
      // Add daily hours
      therapist.daily_hours.forEach(day => {
        if (day.status === 'off') {
          row.push('"OFF"');
        } else if (day.status === 'working') {
          row.push(`"${day.checkin_time} - ${day.checkout_time}"`);
        } else if (day.status === 'partial') {
          row.push(`"${day.checkin_time} - (Active)"`);
        }
      });
      
      csvRows.push(row.join(','));
    });
    
    return Buffer.from(csvRows.join('\n'), 'utf-8');
  }

  /**
   * Export to PDF format (placeholder)
   */
  private async exportToPDF(reportData: TimesheetReportResponseDto): Promise<Buffer> {
    // This would require a PDF library like puppeteer or jsPDF
    // For now, return a simple text representation
    const textContent = `Timesheet Report\n\nDate Range: ${reportData.data.date_range.from} to ${reportData.data.date_range.to}\nTotal Therapists: ${reportData.data.summary.total_therapists}\nTotal Hours: ${reportData.data.summary.total_hours}\n\n`;
    
    return Buffer.from(textContent, 'utf-8');
  }

  /**
   * Update timesheet (Admin only)
   */
  async updateTimesheet(id: string, updateDto: UpdateTimesheetDto, admin_id: number, tenant_id: string | number) {
    const tenantIdStr = String(tenant_id).trim();
    
    // Tìm timesheet chỉ bằng id (không filter theo tenant_id để cho phép đổi tenant_id)
    const timesheet = await this.timesheetRepo.findOne({ 
      where: { id } 
    });
    
    if (!timesheet) {
      throw new HttpException('Timesheet not found', HttpStatus.NOT_FOUND);
    }
    
    // Lấy tenant_id hiện tại của timesheet (để log và update)
    const currentTenantId = String(timesheet.tenant_id).trim();

    // Store old data for history
    const oldData = { ...timesheet };

    // Get current checkin/checkout arrays để merge với update
    const currentCheckinAtArray = timesheet.checkin_at ? (typeof timesheet.checkin_at === 'string' ? JSON.parse(timesheet.checkin_at) : timesheet.checkin_at) : [];
    const currentCheckoutAtArray = timesheet.checkout_at ? (typeof timesheet.checkout_at === 'string' ? JSON.parse(timesheet.checkout_at) : timesheet.checkout_at) : [];
    const currentCheckinLatArray = timesheet.checkin_lat ? (typeof timesheet.checkin_lat === 'string' ? JSON.parse(timesheet.checkin_lat) : timesheet.checkin_lat) : [];
    const currentCheckinLngArray = timesheet.checkin_lng ? (typeof timesheet.checkin_lng === 'string' ? JSON.parse(timesheet.checkin_lng) : timesheet.checkin_lng) : [];
    const currentCheckoutLatArray = timesheet.checkout_lat ? (typeof timesheet.checkout_lat === 'string' ? JSON.parse(timesheet.checkout_lat) : timesheet.checkout_lat) : [];
    const currentCheckoutLngArray = timesheet.checkout_lng ? (typeof timesheet.checkout_lng === 'string' ? JSON.parse(timesheet.checkout_lng) : timesheet.checkout_lng) : [];

    // Update timesheet
    const updateData: any = { ...updateDto };
    if (updateDto.checkin_at) {
      const formattedCheckinTime = this.formatToMySQLDateTime(updateDto.checkin_at);
      const checkinDateStr = formattedCheckinTime.split(' ')[0]; // Lấy YYYY-MM-DD
      
      // Tìm checkin có cùng ngày với checkin được update
      let foundMatchingCheckin = false;
      for (let i = 0; i < currentCheckinAtArray.length; i++) {
        const existingCheckinDateStr = currentCheckinAtArray[i].split(' ')[0]; // Lấy YYYY-MM-DD
        if (existingCheckinDateStr === checkinDateStr) {
          // Tìm thấy checkin cùng ngày, update nó
          currentCheckinAtArray[i] = formattedCheckinTime;
          
          // Update checkin_lat và checkin_lng tương ứng
          if (updateDto.checkin_lat !== undefined) {
            while (currentCheckinLatArray.length < i) {
              currentCheckinLatArray.push(null);
            }
            if (i < currentCheckinLatArray.length) {
              currentCheckinLatArray[i] = updateDto.checkin_lat;
            } else {
              currentCheckinLatArray.push(updateDto.checkin_lat);
            }
          }
          
          if (updateDto.checkin_lng !== undefined) {
            while (currentCheckinLngArray.length < i) {
              currentCheckinLngArray.push(null);
            }
            if (i < currentCheckinLngArray.length) {
              currentCheckinLngArray[i] = updateDto.checkin_lng;
            } else {
              currentCheckinLngArray.push(updateDto.checkin_lng);
            }
          }
          
          foundMatchingCheckin = true;
          break;
        }
      }
      
      // Nếu không tìm thấy checkin cùng ngày, thêm checkin vào cuối
      if (!foundMatchingCheckin) {
        currentCheckinAtArray.push(formattedCheckinTime);
        if (updateDto.checkin_lat !== undefined) {
          currentCheckinLatArray.push(updateDto.checkin_lat);
        }
        if (updateDto.checkin_lng !== undefined) {
          currentCheckinLngArray.push(updateDto.checkin_lng);
        }
      }
      
      updateData.checkin_at = currentCheckinAtArray;
      if (updateDto.checkin_lat !== undefined) {
        updateData.checkin_lat = currentCheckinLatArray;
      }
      if (updateDto.checkin_lng !== undefined) {
        updateData.checkin_lng = currentCheckinLngArray;
      }
    }
    if (updateDto.checkout_at) {
      const formattedCheckoutTime = this.formatToMySQLDateTime(updateDto.checkout_at);
      const checkoutDateStr = formattedCheckoutTime.split(' ')[0]; // Lấy YYYY-MM-DD
      
      // Tìm checkin có cùng ngày với checkout được update
      let foundMatchingCheckin = false;
      for (let i = 0; i < currentCheckinAtArray.length; i++) {
        const checkinDateStr = currentCheckinAtArray[i].split(' ')[0]; // Lấy YYYY-MM-DD
        if (checkinDateStr === checkoutDateStr) {
          // Tìm thấy checkin cùng ngày, update checkout tương ứng
          if (i < currentCheckoutAtArray.length) {
            // Đã có checkout ở vị trí này, update nó
            currentCheckoutAtArray[i] = formattedCheckoutTime;
          } else {
            // Chưa có checkout ở vị trí này, đảm bảo mảng đủ dài và thêm vào vị trí i
            while (currentCheckoutAtArray.length < i) {
              currentCheckoutAtArray.push(null);
            }
            currentCheckoutAtArray[i] = formattedCheckoutTime;
          }
          
          // Update checkout_lat và checkout_lng tương ứng
          const checkoutLat = updateDto.checkout_lat !== undefined ? updateDto.checkout_lat : (currentCheckinLatArray[i] || null);
          const checkoutLng = updateDto.checkout_lng !== undefined ? updateDto.checkout_lng : (currentCheckinLngArray[i] || null);
          
          // Đảm bảo mảng checkout_lat và checkout_lng đủ dài
          while (currentCheckoutLatArray.length < i) {
            currentCheckoutLatArray.push(null);
          }
          while (currentCheckoutLngArray.length < i) {
            currentCheckoutLngArray.push(null);
          }
          
          if (i < currentCheckoutLatArray.length) {
            currentCheckoutLatArray[i] = checkoutLat;
          } else {
            currentCheckoutLatArray.push(checkoutLat);
          }
          
          if (i < currentCheckoutLngArray.length) {
            currentCheckoutLngArray[i] = checkoutLng;
          } else {
            currentCheckoutLngArray.push(checkoutLng);
          }
          
          foundMatchingCheckin = true;
          break;
        }
      }
      
      // Nếu không tìm thấy checkin cùng ngày, thêm checkout vào cuối
      if (!foundMatchingCheckin) {
        currentCheckoutAtArray.push(formattedCheckoutTime);
        const checkoutLat = updateDto.checkout_lat !== undefined ? updateDto.checkout_lat : null;
        const checkoutLng = updateDto.checkout_lng !== undefined ? updateDto.checkout_lng : null;
        currentCheckoutLatArray.push(checkoutLat);
        currentCheckoutLngArray.push(checkoutLng);
      }
      
      updateData.checkout_at = currentCheckoutAtArray;
      updateData.checkout_lat = currentCheckoutLatArray;
      updateData.checkout_lng = currentCheckoutLngArray;
    }
    if (updateDto.notes) {
      // Persist note text directly on timesheet row
      updateData.notes = updateDto.notes;
    }
    
    // Cho phép update tenant_id nếu có trong updateDto
    if (updateDto.tenant_id !== undefined) {
      const newTenantIdStr = String(updateDto.tenant_id).trim();
      updateData.tenant_id = newTenantIdStr;
      console.log(`🔄 Updating tenant_id from "${currentTenantId}" to "${newTenantIdStr}"`);
    }
    
    // Tính lại total_hours nếu có update checkin_at hoặc checkout_at
    if (updateDto.checkin_at || updateDto.checkout_at) {
      // Sử dụng mảng đã được update từ updateData, nếu không có thì dùng mảng hiện tại
      const updatedCheckinArray = updateData.checkin_at !== undefined ? updateData.checkin_at : currentCheckinAtArray;
      const updatedCheckoutArray = updateData.checkout_at !== undefined ? updateData.checkout_at : currentCheckoutAtArray;
      
      // Tính tổng tất cả các session đã hoàn thành (nhóm theo ngày, mỗi ngày chỉ tính một lần)
      let totalWorkingHours = 0;
      const sessionsByDate = new Map<string, number>(); // Map<dateString, hours>
      
      for (let i = 0; i < Math.min(updatedCheckinArray.length, updatedCheckoutArray.length); i++) {
        // Chỉ tính nếu cả checkin và checkout đều không null
        if (updatedCheckinArray[i] && updatedCheckoutArray[i]) {
          const checkinDate = new Date(updatedCheckinArray[i]);
          const checkoutDate = new Date(updatedCheckoutArray[i]);
          const dateStr = updatedCheckinArray[i].split(' ')[0]; // Lấy YYYY-MM-DD
          
          const sessionHours = this.calculateWorkingHours(checkinDate, checkoutDate);
          
          // Nếu ngày này chưa có session nào, hoặc session này dài hơn session đã có, thì cập nhật
          if (!sessionsByDate.has(dateStr) || sessionHours > sessionsByDate.get(dateStr)) {
            sessionsByDate.set(dateStr, sessionHours);
          }
        }
      }
      
      // Tính tổng tất cả các session (mỗi ngày một lần)
      sessionsByDate.forEach((hours) => {
        totalWorkingHours += hours;
      });
      
      updateData.total_hours = totalWorkingHours;
    }
    
    await this.timesheetRepo.update(id, updateData);

    // Get updated timesheet
    const updatedTimesheet = await this.timesheetRepo.findOne({ where: { id } });

    // Add to history (trigger will handle this automatically)
    // Notes are persisted directly on timesheet.notes; no separate notes table required

    const checkinAtArray = typeof updatedTimesheet.checkin_at === 'string' ? JSON.parse(updatedTimesheet.checkin_at) : updatedTimesheet.checkin_at;
    const checkoutAtArray = updatedTimesheet.checkout_at ? (typeof updatedTimesheet.checkout_at === 'string' ? JSON.parse(updatedTimesheet.checkout_at) : updatedTimesheet.checkout_at) : [];

    // Tính working_hours từ tất cả các session (tổng tất cả các lần checkin/checkout)
    let totalWorkingHours = 0;
    
    for (let i = 0; i < Math.min(checkinAtArray.length, checkoutAtArray.length); i++) {
      // Chỉ tính nếu cả checkin và checkout đều không null
      if (checkinAtArray[i] && checkoutAtArray[i]) {
        const checkinDate = new Date(checkinAtArray[i]);
        const checkoutDate = new Date(checkoutAtArray[i]);
        
        const sessionHours = this.calculateWorkingHours(checkinDate, checkoutDate);
        totalWorkingHours += sessionHours;
        }
      }

    // Cập nhật total_hours vào database khi có thay đổi checkin_at hoặc checkout_at
    if (updateDto.checkin_at || updateDto.checkout_at) {
      await this.timesheetRepo.update(id, { total_hours: totalWorkingHours } as any);
    }

    return {
      ...updatedTimesheet,
      working_hours: totalWorkingHours,
      total_hours: totalWorkingHours, // Trả về total_hours đã tính lại
    };
  }

  /**
   * Convert an input date string to MySQL-friendly datetime string (UTC):
   * "YYYY-MM-DD HH:mm:ss". This avoids MySQL errors when using CONVERT_TZ
   * on ISO strings with 'T' and 'Z'.
   */
  private formatToMySQLDateTime(input: string): string {
    if (!input) return null as any;
    const trimmed = String(input).trim();
    // If already in MySQL format (local, no timezone), keep as-is
    const mysqlPattern = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;
    const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/;
    if (mysqlPattern.test(trimmed)) return trimmed;
    if (dateOnlyPattern.test(trimmed)) return `${trimmed} 00:00:00`;
    // Otherwise, parse to ISO and format as UTC to avoid timezone drift
    const d = new Date(trimmed);
    if (isNaN(d.getTime())) throw new Error('Invalid datetime format');
    const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
    const yyyy = d.getUTCFullYear();
    const mm = pad(d.getUTCMonth() + 1);
    const dd = pad(d.getUTCDate());
    const HH = pad(d.getUTCHours());
    const MM = pad(d.getUTCMinutes());
    const SS = pad(d.getUTCSeconds());
    return `${yyyy}-${mm}-${dd} ${HH}:${MM}:${SS}`;
  }

  /**
   * Add note to timesheet
   */
  async addNote(timesheet_id: string, noteDto: TimesheetNoteDto, tenant_id?: string | number) {
    const whereClause: any = { id: timesheet_id };
    if (tenant_id) {
      whereClause.tenant_id = String(tenant_id).trim();
    }
    
    const timesheet = await this.timesheetRepo.findOne({ where: whereClause });
    
    if (!timesheet) {
      throw new HttpException('Timesheet not found or access denied', HttpStatus.NOT_FOUND);
    }

    // Validate tenant_id if provided
    if (tenant_id && timesheet.tenant_id !== String(tenant_id).trim()) {
      throw new HttpException('Timesheet does not belong to your tenant', HttpStatus.FORBIDDEN);
    }

    const note = await this.timesheetNotesRepo.save({
      id: this.generateUUID(),
      timesheet_id,
      ...noteDto,
    });

    return note;
  }

  /**
   * Get timesheet notes
   */
  async getNotes(timesheet_id: string, tenant_id?: string | number) {
    // Validate timesheet belongs to tenant if provided
    if (tenant_id) {
      const tenantIdStr = String(tenant_id).trim();
      const timesheet = await this.timesheetRepo.findOne({
        where: { id: timesheet_id, tenant_id: tenantIdStr },
      });
      
      if (!timesheet) {
        throw new HttpException('Timesheet not found or access denied', HttpStatus.NOT_FOUND);
      }
    }

    const notes = await this.timesheetNotesRepo.find({
      where: { timesheet_id },
      order: { created_at: 'DESC' },
    });

    return notes;
  }

  /**
   * Get detailed checkin/checkout timeline for a timesheet
   */
  async getTimesheetTimeline(timesheet_id: string, tenant_id?: string | number) {
    const timesheet = await this.timesheetRepo.findOne({
      where: { id: timesheet_id },
    });

    if (!timesheet) {
      throw new HttpException('Timesheet not found', HttpStatus.NOT_FOUND);
    }

    // Validate tenant_id if provided
    if (tenant_id && timesheet.tenant_id !== String(tenant_id).trim()) {
      throw new HttpException('Timesheet does not belong to your tenant', HttpStatus.FORBIDDEN);
    }

    // Build timeline from arrays
    const timeline = [];
    
    // Add all checkin events
    const checkinAtArray = timesheet.checkin_at ? (typeof timesheet.checkin_at === 'string' ? JSON.parse(timesheet.checkin_at) : timesheet.checkin_at) : [];
    const checkinLatArray = timesheet.checkin_lat ? (typeof timesheet.checkin_lat === 'string' ? JSON.parse(timesheet.checkin_lat) : timesheet.checkin_lat) : [];
    const checkinLngArray = timesheet.checkin_lng ? (typeof timesheet.checkin_lng === 'string' ? JSON.parse(timesheet.checkin_lng) : timesheet.checkin_lng) : [];
    
    if (checkinAtArray && checkinAtArray.length > 0) {
      for (let i = 0; i < checkinAtArray.length; i++) {
        timeline.push({
          type: 'checkin',
          time: checkinAtArray[i],
          latitude: checkinLatArray[i] || 0,
          longitude: checkinLngArray[i] || 0,
          sequence: i + 1,
        });
      }
    }

    // Add all checkout events
    const checkoutAtArray = timesheet.checkout_at ? (typeof timesheet.checkout_at === 'string' ? JSON.parse(timesheet.checkout_at) : timesheet.checkout_at) : [];
    const checkoutLatArray = timesheet.checkout_lat ? (typeof timesheet.checkout_lat === 'string' ? JSON.parse(timesheet.checkout_lat) : timesheet.checkout_lat) : [];
    const checkoutLngArray = timesheet.checkout_lng ? (typeof timesheet.checkout_lng === 'string' ? JSON.parse(timesheet.checkout_lng) : timesheet.checkout_lng) : [];
    
    if (checkoutAtArray && checkoutAtArray.length > 0) {
      for (let i = 0; i < checkoutAtArray.length; i++) {
        timeline.push({
          type: 'checkout',
          time: checkoutAtArray[i],
          latitude: checkoutLatArray[i] || 0,
          longitude: checkoutLngArray[i] || 0,
          sequence: i + 1,
        });
      }
    }

    // Sort timeline by time
    timeline.sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());

    // Calculate working sessions
    const sessions = [];
    let currentSession = null;

    for (const event of timeline) {
      if (event.type === 'checkin') {
        if (currentSession && currentSession.checkout_time) {
          // Close previous session and start new one
          sessions.push(currentSession);
        }
        currentSession = {
          session_number: sessions.length + 1,
          checkin_time: event.time,
          checkin_lat: event.latitude,
          checkin_lng: event.longitude,
          checkout_time: null,
          checkout_lat: null,
          checkout_lng: null,
          duration_minutes: null,
          status: 'active',
        };
      } else if (event.type === 'checkout' && currentSession) {
        currentSession.checkout_time = event.time;
        currentSession.checkout_lat = event.latitude;
        currentSession.checkout_lng = event.longitude;
        currentSession.status = 'completed';
        
        // Calculate duration
        const durationMs = new Date(event.time).getTime() - new Date(currentSession.checkin_time).getTime();
        currentSession.duration_minutes = Math.round(durationMs / (1000 * 60));
      }
    }

    // Add the last session if it exists
    if (currentSession) {
      sessions.push(currentSession);
    }

    return {
      timesheet_id: timesheet.id,
      user_id: timesheet.user_id,
      therapist_name: `${timesheet.firstname} ${timesheet.lastname}`,
      location_name: timesheet.location_name,
      work_date: timesheet.checkin_date,
      device_name: timesheet.device_name,
      source_ip: timesheet.source_ip,
      created_at: timesheet.created_at,
      timeline,
      sessions,
      summary: {
        total_checkins: timesheet.checkin_at ? (typeof timesheet.checkin_at === 'string' ? JSON.parse(timesheet.checkin_at).length : timesheet.checkin_at.length) : 0,
        total_checkouts: timesheet.checkout_at ? (typeof timesheet.checkout_at === 'string' ? JSON.parse(timesheet.checkout_at).length : timesheet.checkout_at.length) : 0,
        total_sessions: sessions.length,
        completed_sessions: sessions.filter(s => s.status === 'completed').length,
        active_sessions: sessions.filter(s => s.status === 'active').length,
        total_working_minutes: sessions
          .filter(s => s.duration_minutes)
          .reduce((sum, s) => sum + s.duration_minutes, 0),
        total_working_hours: Math.round(
          sessions
            .filter(s => s.duration_minutes)
            .reduce((sum, s) => sum + s.duration_minutes, 0) / 60 * 4
        ) / 4, // Round to nearest 0.25 hours
      },
    };
  }

  /**
   * Get daily timeline for a therapist on a specific date
   */
  async getDailyTimeline(tenantId: string | number, user_id: string, date: string) {
    const targetDate = new Date(date);
    const startOfDay = new Date(targetDate.setHours(0, 0, 0, 0));
    const endOfDay = new Date(targetDate.setHours(23, 59, 59, 999));
    
    const tenantIdStr = String(tenantId).trim();
    const timesheets = await this.timesheetRepo.find({
      where: {
        tenant_id: tenantIdStr,
        user_id,
        checkin_date: targetDate,
      },
      order: { created_at: 'ASC' },
    });

    if (timesheets.length === 0) {
      return {
        user_id,
        date,
        message: 'No timesheets found for this date',
        timesheets: [],
      };
    }

    const dailyTimeline = [];

    for (const timesheet of timesheets) {
      const timeline = await this.getTimesheetTimeline(timesheet.id);
      dailyTimeline.push(timeline);
    }

    // Calculate daily summary
    const dailySummary = {
      total_checkins: dailyTimeline.reduce((sum, t) => sum + t.summary.total_checkins, 0),
      total_checkouts: dailyTimeline.reduce((sum, t) => sum + t.summary.total_checkouts, 0),
      total_sessions: dailyTimeline.reduce((sum, t) => sum + t.summary.total_sessions, 0),
      total_working_hours: dailyTimeline.reduce((sum, t) => sum + t.summary.total_working_hours, 0),
      locations_worked: [...new Set(dailyTimeline.map(t => t.location_name))],
    };

    return {
      user_id,
      therapist_name: dailyTimeline[0]?.therapist_name || 'Unknown',
      date,
      timesheets: dailyTimeline,
      summary: dailySummary,
    };
  }

  /**
   * Get timesheet analytics
   */
  async getAnalytics(params: AnalyticsDto) {
    const { tenant_id, from, to, location_id } = params;

    // Validate tenant_id - chấp nhận cả integer và UUID (char(36))
    if (!tenant_id || (typeof tenant_id === 'string' && tenant_id.trim() === '')) {
      throw new HttpException('tenant_id is required', HttpStatus.BAD_REQUEST);
    }

    // Validate location_id belongs to tenant if provided
    if (location_id) {
      const locationCheck = await this.dataSource.query(`
        SELECT id FROM locations 
        WHERE id = ? AND tenant_id = ?
        LIMIT 1
      `, [location_id, tenant_id]);
      
      if (locationCheck.length === 0) {
        throw new HttpException('Location does not belong to this tenant', HttpStatus.FORBIDDEN);
      }
    }

    // Daily stats
    const dailyStats = await this.dataSource.query(`
      SELECT 
        DATE(JSON_EXTRACT(checkin_at, "$[0]")) as date,
        SUM(CASE WHEN JSON_EXTRACT(checkout_at, "$[0]") IS NOT NULL 
          THEN TIMESTAMPDIFF(MINUTE, JSON_EXTRACT(checkin_at, "$[0]"), JSON_EXTRACT(checkout_at, "$[0]")) / 60.0 
          ELSE TIMESTAMPDIFF(MINUTE, JSON_EXTRACT(checkin_at, "$[0]"), NOW()) / 60.0 END) as total_hours,
        COUNT(*) as total_sessions,
        COUNT(DISTINCT user_id) as unique_therapists
      FROM timesheet 
      WHERE tenant_id = ?
        AND JSON_EXTRACT(checkin_at, "$[0]") BETWEEN ? AND ?
      ${location_id ? 'AND location_id = ?' : ''}
      GROUP BY DATE(JSON_EXTRACT(checkin_at, "$[0]"))
      ORDER BY date DESC
    `, location_id ? [tenant_id, from, to, location_id] : [tenant_id, from, to]);

    // Location stats
    const locationStats = await this.dataSource.query(`
      SELECT 
        l.id as location_id,
        l.name as location_name,
        SUM(CASE WHEN JSON_EXTRACT(t.checkout_at, "$[0]") IS NOT NULL 
          THEN TIMESTAMPDIFF(MINUTE, JSON_EXTRACT(t.checkin_at, "$[0]"), JSON_EXTRACT(t.checkout_at, "$[0]")) / 60.0 
          ELSE TIMESTAMPDIFF(MINUTE, JSON_EXTRACT(t.checkin_at, "$[0]"), NOW()) / 60.0 END) as total_hours,
        COUNT(*) as total_sessions,
        AVG(CASE WHEN JSON_EXTRACT(t.checkout_at, "$[0]") IS NOT NULL 
          THEN TIMESTAMPDIFF(MINUTE, JSON_EXTRACT(t.checkin_at, "$[0]"), JSON_EXTRACT(t.checkout_at, "$[0]")) / 60.0 
          ELSE TIMESTAMPDIFF(MINUTE, JSON_EXTRACT(t.checkin_at, "$[0]"), NOW()) / 60.0 END) as average_hours_per_session
      FROM timesheet t
      JOIN locations l ON BINARY l.id = BINARY t.location_id AND l.tenant_id = t.tenant_id
      WHERE t.tenant_id = ?
        AND JSON_EXTRACT(t.checkin_at, "$[0]") BETWEEN ? AND ?
      ${location_id ? 'AND t.location_id = ?' : ''}
      GROUP BY l.id, l.name
      ORDER BY total_hours DESC
    `, location_id ? [tenant_id, from, to, location_id] : [tenant_id, from, to]);

    // Employee stats
    const employeeStats = await this.dataSource.query(`
      SELECT 
        user_id,
        CONCAT(firstname, ' ', lastname) as therapist_name,
        SUM(CASE WHEN JSON_EXTRACT(checkout_at, "$[0]") IS NOT NULL 
          THEN TIMESTAMPDIFF(MINUTE, JSON_EXTRACT(checkin_at, "$[0]"), JSON_EXTRACT(checkout_at, "$[0]")) / 60.0 
          ELSE TIMESTAMPDIFF(MINUTE, JSON_EXTRACT(checkin_at, "$[0]"), NOW()) / 60.0 END) as total_hours,
        COUNT(*) as total_sessions,
        AVG(CASE WHEN JSON_EXTRACT(checkout_at, "$[0]") IS NOT NULL 
          THEN TIMESTAMPDIFF(MINUTE, JSON_EXTRACT(checkin_at, "$[0]"), JSON_EXTRACT(checkout_at, "$[0]")) / 60.0 
          ELSE TIMESTAMPDIFF(MINUTE, JSON_EXTRACT(checkin_at, "$[0]"), NOW()) / 60.0 END) as average_hours_per_day
      FROM timesheet 
      WHERE tenant_id = ?
        AND JSON_EXTRACT(checkin_at, "$[0]") BETWEEN ? AND ?
      ${location_id ? 'AND location_id = ?' : ''}
      GROUP BY user_id, firstname, lastname
      ORDER BY total_hours DESC
    `, location_id ? [tenant_id, from, to, location_id] : [tenant_id, from, to]);

    // Alerts
    const alerts = await this.dataSource.query(`
      SELECT 
        'forgot_checkout' as type,
        'Employees who forgot to checkout' as message,
        COUNT(*) as count
      FROM timesheet 
      WHERE tenant_id = ?
        AND JSON_EXTRACT(checkout_at, "$[0]") IS NULL 
        AND JSON_EXTRACT(checkin_at, "$[0]") < DATE_SUB(NOW(), INTERVAL 8 HOUR)
        AND JSON_EXTRACT(checkin_at, "$[0]") BETWEEN ? AND ?
      ${location_id ? 'AND location_id = ?' : ''}
    `, location_id ? [tenant_id, from, to, location_id] : [tenant_id, from, to]);

    return {
      daily_stats: dailyStats,
      location_stats: locationStats,
      employee_stats: employeeStats,
      alerts,
    };
  }

  /**
   * Delete specific day from timesheet (Admin only) - Simple version
   */
  async deleteTimesheetDay(timesheet_id: string, target_date: string, tenant_id?: string | number) {
    const whereClause: any = { id: timesheet_id };
    if (tenant_id) {
      whereClause.tenant_id = String(tenant_id).trim();
    }
    
    const timesheet = await this.timesheetRepo.findOne({ 
      where: whereClause
    });
    
    if (!timesheet) {
      throw new HttpException('Timesheet not found or access denied', HttpStatus.NOT_FOUND);
    }

    // Validate tenant_id if provided
    if (tenant_id && timesheet.tenant_id !== String(tenant_id).trim()) {
      throw new HttpException('Timesheet does not belong to your tenant', HttpStatus.FORBIDDEN);
    }

    // Parse existing checkin/checkout arrays
    const checkinAtArray = typeof timesheet.checkin_at === 'string' 
      ? JSON.parse(timesheet.checkin_at) 
      : timesheet.checkin_at || [];
    
    const checkoutAtArray = typeof timesheet.checkout_at === 'string' 
      ? JSON.parse(timesheet.checkout_at) 
      : timesheet.checkout_at || [];

    const checkinLatArray = typeof timesheet.checkin_lat === 'string' 
      ? JSON.parse(timesheet.checkin_lat) 
      : timesheet.checkin_lat || [];
    
    const checkinLngArray = typeof timesheet.checkin_lng === 'string' 
      ? JSON.parse(timesheet.checkin_lng) 
      : timesheet.checkin_lng || [];

    const checkoutLatArray = typeof timesheet.checkout_lat === 'string' 
      ? JSON.parse(timesheet.checkout_lat) 
      : timesheet.checkout_lat || [];
    
    const checkoutLngArray = typeof timesheet.checkout_lng === 'string' 
      ? JSON.parse(timesheet.checkout_lng) 
      : timesheet.checkout_lng || [];

    // Find and remove entries for the target date
    const targetDate = new Date(target_date);
    const targetDateStr = targetDate.toISOString().split('T')[0]; // YYYY-MM-DD format

    const originalCheckinCount = checkinAtArray.length;
    const originalCheckoutCount = checkoutAtArray.length;

    // Filter out entries for the target date
    const filteredCheckinTimes = [];
    const filteredCheckoutTimes = [];
    const filteredCheckinLats = [];
    const filteredCheckinLngs = [];
    const filteredCheckoutLats = [];
    const filteredCheckoutLngs = [];

    // Filter checkin times
    for (let i = 0; i < checkinAtArray.length; i++) {
      const checkinDate = new Date(checkinAtArray[i]);
      const checkinDateStr = checkinDate.toISOString().split('T')[0];
      
      if (checkinDateStr !== targetDateStr) {
        filteredCheckinTimes.push(checkinAtArray[i]);
        if (checkinLatArray[i] !== undefined) filteredCheckinLats.push(checkinLatArray[i]);
        if (checkinLngArray[i] !== undefined) filteredCheckinLngs.push(checkinLngArray[i]);
      }
    }

    // Filter checkout times
    for (let i = 0; i < checkoutAtArray.length; i++) {
      const checkoutDate = new Date(checkoutAtArray[i]);
      const checkoutDateStr = checkoutDate.toISOString().split('T')[0];
      
      if (checkoutDateStr !== targetDateStr) {
        filteredCheckoutTimes.push(checkoutAtArray[i]);
        if (checkoutLatArray[i] !== undefined) filteredCheckoutLats.push(checkoutLatArray[i]);
        if (checkoutLngArray[i] !== undefined) filteredCheckoutLngs.push(checkoutLngArray[i]);
      }
    }

    // Check if any entries were found for the target date
    const removedCheckins = originalCheckinCount - filteredCheckinTimes.length;
    const removedCheckouts = originalCheckoutCount - filteredCheckoutTimes.length;

    if (removedCheckins === 0 && removedCheckouts === 0) {
      throw new HttpException(
        `No data found for date ${target_date}`,
        HttpStatus.NOT_FOUND
      );
    }

    // Update timesheet with filtered data
    const updateData: any = {
      checkin_at: filteredCheckinTimes,
      checkout_at: filteredCheckoutTimes,
      checkin_lat: filteredCheckinLats,
      checkin_lng: filteredCheckinLngs,
      checkout_lat: filteredCheckoutLats,
      checkout_lng: filteredCheckoutLngs
    };

    // Recalculate total hours if there are remaining entries
    if (filteredCheckinTimes.length > 0) {
      if (filteredCheckoutTimes.length > 0) {
        // Calculate from first checkin to last checkout
        const firstCheckin = new Date(filteredCheckinTimes[0]);
        const lastCheckout = new Date(filteredCheckoutTimes[filteredCheckoutTimes.length - 1]);
        updateData.total_hours = this.calculateWorkingHours(firstCheckin, lastCheckout);
      } else {
        // Calculate from first checkin to now
        const firstCheckin = new Date(filteredCheckinTimes[0]);
        updateData.total_hours = this.calculateWorkingHours(firstCheckin, new Date());
      }
    } else {
      // No checkins left, set total_hours to 0
      updateData.total_hours = 0;
    }

    // Update status based on remaining data
    if (filteredCheckinTimes.length === 0) {
      updateData.status = 'CANCELLED'; // Use CANCELLED instead of DELETED
    } else if (filteredCheckoutTimes.length === 0) {
      updateData.status = 'ACTIVE';
    } else {
      updateData.status = 'COMPLETED';
    }

    await this.timesheetRepo.update(timesheet_id, updateData);

    // Save to timesheet_history
    try {
      const historyId = crypto.randomUUID ? crypto.randomUUID() : (await this.dataSource.query('SELECT UUID() as id'))[0].id;
      
      // Prepare old data (before deletion)
      const oldData = {
        checkin_at: checkinAtArray,
        checkout_at: checkoutAtArray,
        checkin_lat: checkinLatArray,
        checkin_lng: checkinLngArray,
        checkout_lat: checkoutLatArray,
        checkout_lng: checkoutLngArray,
        total_hours: timesheet.total_hours,
        status: timesheet.status,
        deleted_date: target_date,
        deleted_entries: {
          checkins: removedCheckins,
          checkouts: removedCheckouts,
          total_removed: removedCheckins + removedCheckouts
        }
      };

      // Prepare new data (after deletion)
      const newData = {
        checkin_at: filteredCheckinTimes,
        checkout_at: filteredCheckoutTimes,
        checkin_lat: filteredCheckinLats,
        checkin_lng: filteredCheckinLngs,
        checkout_lat: filteredCheckoutLats,
        checkout_lng: filteredCheckoutLngs,
        total_hours: updateData.total_hours,
        status: updateData.status
      };

      await this.timesheetHistoryRepo.save({
        id: historyId,
        timesheet_id: timesheet_id,
        action: 'delete',
        old_data: oldData,
        new_data: newData,
        edited_by: 1, // Default admin ID
        edited_by_name: 'System',
        edited_at: new Date()
      });
    } catch (err) {
      console.log('Could not save to timesheet_history:', err);
    }

    // Add note about the deletion
    // No-op: skip writing to notes table; using inline timesheet.notes instead

    return {
      success: true,
      message: `Successfully deleted data for date ${target_date}`,
      deleted_entries: {
        checkins: removedCheckins,
        checkouts: removedCheckouts,
        total_removed: removedCheckins + removedCheckouts
      },
      remaining_entries: {
        checkins: filteredCheckinTimes.length,
        checkouts: filteredCheckoutTimes.length
      }
    };
  }

  /**
   * Get available dates for deletion from a timesheet
   */
  async getTimesheetDeletableDates(timesheet_id: string, tenant_id?: string | number) {
    const whereClause: any = { id: timesheet_id };
    if (tenant_id) {
      whereClause.tenant_id = String(tenant_id).trim();
    }
    
    const timesheet = await this.timesheetRepo.findOne({ 
      where: whereClause
    });
    
    if (!timesheet) {
      throw new HttpException('Timesheet not found or access denied', HttpStatus.NOT_FOUND);
    }

    // Validate tenant_id if provided
    if (tenant_id && timesheet.tenant_id !== String(tenant_id).trim()) {
      throw new HttpException('Timesheet does not belong to your tenant', HttpStatus.FORBIDDEN);
    }

    // Parse existing checkin/checkout arrays
    const checkinAtArray = typeof timesheet.checkin_at === 'string' 
      ? JSON.parse(timesheet.checkin_at) 
      : timesheet.checkin_at || [];
    
    const checkoutAtArray = typeof timesheet.checkout_at === 'string' 
      ? JSON.parse(timesheet.checkout_at) 
      : timesheet.checkout_at || [];

    // Collect all unique dates
    const dateMap = new Map();
    
    // Process checkin dates
    checkinAtArray.forEach((checkinTime: string, index: number) => {
      const date = new Date(checkinTime);
      const dateStr = date.toISOString().split('T')[0];
      
      if (!dateMap.has(dateStr)) {
        dateMap.set(dateStr, {
          date: dateStr,
          formatted_date: date.toLocaleDateString('vi-VN'),
          checkins: [],
          checkouts: []
        });
      }
      
      dateMap.get(dateStr).checkins.push({
        time: checkinTime,
        index: index
      });
    });

    // Process checkout dates
    checkoutAtArray.forEach((checkoutTime: string, index: number) => {
      const date = new Date(checkoutTime);
      const dateStr = date.toISOString().split('T')[0];
      
      if (!dateMap.has(dateStr)) {
        dateMap.set(dateStr, {
          date: dateStr,
          formatted_date: date.toLocaleDateString('vi-VN'),
          checkins: [],
          checkouts: []
        });
      }
      
      dateMap.get(dateStr).checkouts.push({
        time: checkoutTime,
        index: index
      });
    });

    // Convert to array and sort by date
    const deletableDates = Array.from(dateMap.values())
      .map(dateInfo => ({
        ...dateInfo,
        total_entries: dateInfo.checkins.length + dateInfo.checkouts.length,
        can_delete: true
      }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return {
      timesheet_id,
      user_name: `${timesheet.firstname} ${timesheet.lastname}`,
      location_name: timesheet.location_name,
      total_dates: deletableDates.length,
      dates: deletableDates
    };
  }

  /**
   * Delete multiple days from timesheet (Admin only)
   */
  async deleteMultipleTimesheetDays(timesheet_id: string, target_dates: string[], tenant_id?: string | number) {
    const results = [];
    const errors = [];

    for (const target_date of target_dates) {
      try {
      const result = await this.deleteTimesheetDay(timesheet_id, target_date, tenant_id);
      results.push({
        date: target_date,
        success: true,
        ...result
      });
      } catch (error) {
        errors.push({
          date: target_date,
          success: false,
          error: error.message
        });
      }
    }

    return {
      success: errors.length === 0,
      message: `Processed ${target_dates.length} days. Successful: ${results.length}, Errors: ${errors.length}`,
      results,
      errors,
      summary: {
        total_processed: target_dates.length,
        successful: results.length,
        failed: errors.length
      }
    };
  }

  /**
   * Simple delete day method - just pass timesheet_id and date
   */
  async deleteDay(timesheet_id: string, date: string, tenant_id?: string | number) {
    return await this.deleteTimesheetDay(timesheet_id, date, tenant_id);
  }

  /**
   * Simple get deletable dates method
   */
  async getDeletableDates(timesheet_id: string, tenant_id?: string | number) {
    return await this.getTimesheetDeletableDates(timesheet_id, tenant_id);
  }

  /**
   * Simple delete multiple days method
   */
  async deleteDays(timesheet_id: string, dates: string[], tenant_id?: string | number) {
    return await this.deleteMultipleTimesheetDays(timesheet_id, dates, tenant_id);
  }

  /**
   * Delete today's data from timesheet
   */
  async deleteToday(timesheet_id: string, tenant_id?: string | number) {
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
    return await this.deleteTimesheetDay(timesheet_id, today, tenant_id);
  }

  /**
   * Delete yesterday's data from timesheet
   */
  async deleteYesterday(timesheet_id: string, tenant_id?: string | number) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];
    return await this.deleteTimesheetDay(timesheet_id, yesterdayStr, tenant_id);
  }

  /**
   * Get deletion history for a timesheet
   */
  async getDeletionHistory(timesheet_id: string, tenant_id?: string | number) {
    // Validate timesheet belongs to tenant if provided
    if (tenant_id) {
      const tenantIdStr = String(tenant_id).trim();
      const timesheet = await this.timesheetRepo.findOne({
        where: { id: timesheet_id, tenant_id: tenantIdStr },
      });
      
      if (!timesheet) {
        throw new HttpException('Timesheet not found or access denied', HttpStatus.NOT_FOUND);
      }
    }

    const history = await this.timesheetHistoryRepo.find({
      where: {
        timesheet_id: timesheet_id,
        action: 'delete'
      },
      order: { edited_at: 'DESC' }
    });

    return {
      timesheet_id,
      total_deletions: history.length,
      deletions: history.map(record => ({
        id: record.id,
        deleted_date: record.old_data?.deleted_date,
        deleted_entries: record.old_data?.deleted_entries,
        edited_by: record.edited_by_name,
        edited_at: record.edited_at,
        old_total_hours: record.old_data?.total_hours,
        new_total_hours: record.new_data?.total_hours,
        old_status: record.old_data?.status,
        new_status: record.new_data?.status
      }))
    };
  }

  /**
   * Delete entire timesheet (Admin only) - Legacy method
   */
  async deleteTimesheet(id: string, admin_id: number, tenant_id: string | number) {
    const tenantIdStr = String(tenant_id).trim();
    const timesheet = await this.timesheetRepo.findOne({ 
      where: { 
        id,
        tenant_id: tenantIdStr
      } 
    });
    
    if (!timesheet) {
      throw new HttpException('Timesheet not found or access denied', HttpStatus.NOT_FOUND);
    }

    // Delete related notes first (ignore if table doesn't exist)
    // Skip deleting from optional timesheet_notes table
    
    // Delete timesheet (trigger will handle history)
    await this.timesheetRepo.delete(id);

    return { success: true };
  }

  // Helper methods

  /**
   * Format thời gian hệ thống (lấy đúng giờ của máy/server)
   * Format: "YYYY-MM-DD HH:mm:ss"
   */
  private formatSystemTime(date?: Date): string {
    const now = date || new Date();
    
    // Lấy trực tiếp giờ hệ thống của máy/server
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  }

  /**
   * Format thời gian theo timezone tương ứng
   * Hỗ trợ cả timezone offset (+08:00) và timezone name (Australia/Perth)
   */
  private formatLocalTime(date?: Date, timezone?: string): string {
    const now = date || new Date();
    const targetTimezone = timezone || 'Asia/Ho_Chi_Minh'; // Default to Vietnam
    
    // Nếu timezone là offset format (+08:00), tính toán thủ công
    if (targetTimezone && targetTimezone.match(/^[+-]\d{2}:\d{2}$/)) {
      const offsetMatch = targetTimezone.match(/^([+-])(\d{2}):(\d{2})$/);
      if (offsetMatch) {
        const sign = offsetMatch[1] === '+' ? 1 : -1;
        const hours = parseInt(offsetMatch[2], 10);
        const minutes = parseInt(offsetMatch[3], 10);
        const offsetMinutes = sign * (hours * 60 + minutes);
        
        // Tính thời gian UTC
        const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
        // Áp dụng offset
        const localTime = new Date(utcTime + (offsetMinutes * 60000));
        
        // Format thành "YYYY-MM-DD HH:mm:ss"
        const year = localTime.getUTCFullYear();
        const month = String(localTime.getUTCMonth() + 1).padStart(2, '0');
        const day = String(localTime.getUTCDate()).padStart(2, '0');
        const hoursStr = String(localTime.getUTCHours()).padStart(2, '0');
        const minutesStr = String(localTime.getUTCMinutes()).padStart(2, '0');
        const secondsStr = String(localTime.getUTCSeconds()).padStart(2, '0');
        
        return `${year}-${month}-${day} ${hoursStr}:${minutesStr}:${secondsStr}`;
      }
    }
    
    // Nếu là timezone name, dùng toLocaleString
    try {
      const localTimeString = now.toLocaleString("sv-SE", {timeZone: targetTimezone});
      // sv-SE format: "2025-10-21 16:10:00" (YYYY-MM-DD HH:mm:ss)
      return localTimeString;
    } catch (error) {
      console.error(`❌ Lỗi formatLocalTime với timezone "${targetTimezone}":`, error.message);
      // Fallback về default timezone nếu có lỗi
      try {
        return now.toLocaleString("sv-SE", {timeZone: 'Asia/Ho_Chi_Minh'});
      } catch (fallbackError) {
        // Nếu vẫn lỗi, dùng formatSystemTime
        return this.formatSystemTime(now);
      }
    }
  }

  /**
   * Lấy timezone dựa trên tenant hoặc location (ưu tiên location timezone nếu có)
   * Nếu location chưa có timezone, tự động detect từ address
   * Lưu ý: location.timezone có thể là offset (ví dụ: +10:00) hoặc timezone name (ví dụ: Australia/Sydney)
   */
  private async getTimezoneForLocationOrTenant(location: any, tenantId: string): Promise<string> {
    // Kiểm tra timezone từ location
    if (location?.timezone && location.timezone.trim() !== '') {
      const locationTimezone = location.timezone.trim();
      
      // Nếu là offset format (bắt đầu bằng + hoặc -), cần detect lại từ address để lấy timezone name
      // vì formatLocalTime cần timezone name, không phải offset
      if (locationTimezone.match(/^[+-]\d{2}:\d{2}$/)) {
        // Nếu có address, detect lại từ address
        if (location?.address) {
          const detectedTimezone = this.getTimezoneFromAddress(location.address);
          if (detectedTimezone) {
            console.log(`✅ Location có timezone offset "${locationTimezone}", detect lại timezone name "${detectedTimezone}" từ address`);
            return detectedTimezone;
          }
        }
        // Nếu không detect được, fallback về tenant timezone
        console.log(`⚠️ Location có timezone offset "${locationTimezone}" nhưng không thể detect timezone name, dùng tenant timezone`);
        return await this.getTimezoneForTenant(tenantId);
      }
      
      // Nếu là timezone name (không phải offset), dùng trực tiếp
      return locationTimezone;
    }
    
    // Nếu chưa có timezone, thử detect từ address
    if (location?.address) {
      const detectedTimezone = this.getTimezoneFromAddress(location.address);
      if (detectedTimezone) {
        console.log(`✅ Đã tự động detect timezone "${detectedTimezone}" từ address của location`);
        return detectedTimezone;
      }
    }
    
    // Fallback về tenant timezone
    return await this.getTimezoneForTenant(tenantId);
  }

  /**
   * Lấy timezone dựa trên country name từ address
   */
  private getTimezoneFromCountry(country: string): string | null {
    if (!country) return null;
    
    const countryLower = country.toLowerCase().trim();
    
    // Map country names với timezone
    const countryTimezoneMap: { [key: string]: string } = {
      // Vietnam
      'vietnam': 'Asia/Ho_Chi_Minh',
      'việt nam': 'Asia/Ho_Chi_Minh',
      'vn': 'Asia/Ho_Chi_Minh',
      
      // Australia - có thể detect thành phố cụ thể sau
      'australia': 'Australia/Sydney',
      'au': 'Australia/Sydney',
      
      // Các nước khác có thể thêm sau
      'singapore': 'Asia/Singapore',
      'sg': 'Asia/Singapore',
      'thailand': 'Asia/Bangkok',
      'th': 'Asia/Bangkok',
      'indonesia': 'Asia/Jakarta',
      'id': 'Asia/Jakarta',
      'malaysia': 'Asia/Kuala_Lumpur',
      'my': 'Asia/Kuala_Lumpur',
      'philippines': 'Asia/Manila',
      'ph': 'Asia/Manila',
      'japan': 'Asia/Tokyo',
      'jp': 'Asia/Tokyo',
      'south korea': 'Asia/Seoul',
      'korea': 'Asia/Seoul',
      'kr': 'Asia/Seoul',
      'china': 'Asia/Shanghai',
      'cn': 'Asia/Shanghai',
      'hong kong': 'Asia/Hong_Kong',
      'hk': 'Asia/Hong_Kong',
      'taiwan': 'Asia/Taipei',
      'tw': 'Asia/Taipei',
    };
    
    return countryTimezoneMap[countryLower] || null;
  }

  /**
   * Lấy timezone dựa trên city và country từ address (ưu tiên city cụ thể)
   */
  private getTimezoneFromAddress(address: any): string | null {
    if (!address) return null;
    
    const country = address.country || address.Country || '';
    const city = address.city || address.City || '';
    
    // Nếu có city cụ thể của Úc, dùng timezone của thành phố đó
    if (country && (country.toLowerCase().includes('australia') || country.toLowerCase() === 'au')) {
      const cityLower = city.toLowerCase().trim();
      const australiaCityMap: { [key: string]: string } = {
        'sydney': 'Australia/Sydney',
        'melbourne': 'Australia/Melbourne',
        'brisbane': 'Australia/Brisbane',
        'perth': 'Australia/Perth',
        'adelaide': 'Australia/Adelaide',
        'darwin': 'Australia/Darwin',
        'hobart': 'Australia/Hobart',
        'canberra': 'Australia/Canberra',
      };
      
      if (cityLower && australiaCityMap[cityLower]) {
        return australiaCityMap[cityLower];
      }
    }
    
    // Fallback về country timezone
    return this.getTimezoneFromCountry(country);
  }

  /**
   * Lấy timezone dựa trên tenant
   */
  private getTimezoneForTenant(tenantId: string): string {
    const numeric = parseInt(tenantId, 10);
    const timezoneMap: { [key: number]: string } = {
      1: 'Asia/Ho_Chi_Minh',
      2: 'Australia/Sydney',
      3: 'Asia/Ho_Chi_Minh',
    };
    return timezoneMap[numeric] || 'Asia/Ho_Chi_Minh';
  }

  /**
   * Lưu timezone vào location nếu chưa có (cho Therapist)
   * Hỗ trợ cả timezone offset (+08:00) và timezone name (Australia/Perth)
   * Nếu chưa có timezone, sẽ detect từ address và lưu offset
   */
  private async saveTimezoneToLocation(tenantId: string, locationId: string, address: any): Promise<string | null> {
    try {
      // Kiểm tra xem location đã có timezone chưa
      const locationResult = await this.dataSource.query(
        `SELECT timezone FROM locations WHERE BINARY id = BINARY ? AND tenant_id = ? LIMIT 1`,
        [locationId, tenantId]
      );
      
      if (locationResult && locationResult.length > 0 && locationResult[0].timezone) {
        const existingTimezone = locationResult[0].timezone.trim();
        // Dùng trực tiếp timezone đã có (có thể là offset hoặc name)
        return existingTimezone || null;
      }
      
      // Chưa có timezone, detect từ address và convert sang offset
      const detectedTimezoneName = this.getTimezoneFromAddress(address);
      if (detectedTimezoneName) {
        // Convert timezone name sang offset
        const offset = this.getTimezoneOffset(detectedTimezoneName);
        if (offset) {
          // Lưu offset vào location
          await this.dataSource.query(
            `UPDATE locations SET timezone = ? WHERE BINARY id = BINARY ? AND tenant_id = ?`,
            [offset, locationId, tenantId]
          );
          console.log(`✅ Đã lưu timezone offset "${offset}" (từ "${detectedTimezoneName}") vào location ${locationId}`);
          return offset;
        }
      }
      
      return null;
    } catch (error) {
      console.error('Lỗi khi lưu timezone vào location:', error);
      return null;
    }
  }

  /**
   * Convert timezone name sang offset format (+08:00)
   */
  private getTimezoneOffset(timezoneName: string): string | null {
    try {
      // Dùng map các timezone phổ biến (chính xác và nhanh hơn)
      const timezoneOffsetMap: { [key: string]: string } = {
        'Asia/Ho_Chi_Minh': '+07:00',
        'Australia/Perth': '+08:00',
        'Australia/Sydney': '+10:00',
        'Australia/Melbourne': '+10:00',
        'Australia/Brisbane': '+10:00',
        'Australia/Adelaide': '+09:30',
        'Australia/Darwin': '+09:30',
        'Australia/Hobart': '+10:00',
        'Australia/Canberra': '+10:00',
      };
      
      if (timezoneOffsetMap[timezoneName]) {
        return timezoneOffsetMap[timezoneName];
      }
      
      // Nếu không có trong map, tính toán từ thời gian hiện tại
      const now = new Date();
      
      // Lấy thời gian UTC
      const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
      
      // Lấy thời gian theo timezone name
      const tzString = now.toLocaleString('en-US', { 
        timeZone: timezoneName,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      });
      
      // Parse thời gian từ timezone
      const tzParts = tzString.match(/(\d+)\/(\d+)\/(\d+),?\s+(\d+):(\d+):(\d+)/);
      if (tzParts) {
        const tzDate = new Date(
          parseInt(tzParts[3]), // year
          parseInt(tzParts[1]) - 1, // month (0-indexed)
          parseInt(tzParts[2]), // day
          parseInt(tzParts[4]), // hour
          parseInt(tzParts[5]), // minute
          parseInt(tzParts[6]) // second
        );
        
        // Tính offset (milliseconds)
        const offsetMs = tzDate.getTime() - utcTime;
        const offsetMinutes = Math.round(offsetMs / 60000);
        const offsetHours = Math.floor(Math.abs(offsetMinutes) / 60);
        const offsetMins = Math.abs(offsetMinutes) % 60;
        const sign = offsetMinutes >= 0 ? '+' : '-';
        
        return `${sign}${String(offsetHours).padStart(2, '0')}:${String(offsetMins).padStart(2, '0')}`;
      }
      
      // Fallback về default nếu không tính được
      console.warn(`⚠️ Không thể tính offset cho timezone "${timezoneName}", dùng default +07:00`);
      return '+07:00';
    } catch (error) {
      console.error(`Lỗi khi convert timezone "${timezoneName}" sang offset:`, error);
      return '+07:00'; // Fallback về default
    }
  }

  private async getActiveTimesheet(tenant_id: string, user_id: string, location_id?: string) {
    // Tìm timesheet của user - không filter theo ngày trong SQL để tránh vấn đề timezone
    // Sẽ filter theo ngày trong code sau khi lấy timezone của location
    console.log(`🔍 getActiveTimesheet: tenant_id=${tenant_id} (type: ${typeof tenant_id}), user_id=${user_id}, location_id=${location_id}`);
    
    const qb = this.timesheetRepo
      .createQueryBuilder('t')
      .where('BINARY t.user_id = BINARY :user_id', { user_id })
      .andWhere('t.tenant_id = :tenant_id', { tenant_id });
    
    // Nếu có location_id, chỉ tìm timesheet tại location đó
    if (location_id) {
      qb.andWhere('BINARY t.location_id = BINARY :location_id', { location_id });
    }
    
    qb.orderBy('t.created_at', 'DESC');
    
    // Lấy tất cả timesheet (có thể có nhiều ngày)
    const timesheets = await qb.getMany();
    
    console.log(`🔍 Found ${timesheets.length} timesheet(s) for user ${user_id}`);
    if (timesheets.length > 0) {
      timesheets.forEach((ts, idx) => {
        console.log(`  Timesheet ${idx + 1}: id=${ts.id}, location_id=${ts.location_id}, checkin_at=${JSON.stringify(ts.checkin_at)}, created_at=${ts.created_at}`);
      });
    }
    
    if (!timesheets || timesheets.length === 0) {
      return null;
    }
    
    // Tìm timesheet có check-in trong ngày hiện tại theo timezone của location
    const now = new Date();
    
    // Cache timezone nếu có location_id để tránh query nhiều lần
    let cachedTimezone: string | null = null;
    if (location_id) {
      try {
        const locationResult = await this.dataSource.query(
          `SELECT timezone, address FROM locations WHERE id = ? AND tenant_id = ? LIMIT 1`,
          [location_id, tenant_id]
        );
        if (locationResult && locationResult[0]) {
          const tz = locationResult[0].timezone?.trim();
          if (tz) {
            // Nếu là offset format, cần detect timezone name từ address
            if (tz.match(/^[+-]\d{2}:\d{2}$/)) {
              if (locationResult[0].address) {
                const detectedTz = this.getTimezoneFromAddress(locationResult[0].address);
                if (detectedTz) {
                  cachedTimezone = detectedTz;
                }
              }
            } else {
              cachedTimezone = tz;
            }
          }
        }
      } catch (error) {
        console.log('Could not get location timezone, using default:', error.message);
      }
    }
    
    for (const timesheet of timesheets) {
      const checkinAtArray = typeof timesheet.checkin_at === 'string' 
        ? JSON.parse(timesheet.checkin_at) 
        : timesheet.checkin_at || [];
      
      if (checkinAtArray.length === 0) {
        continue;
      }
      
      // Lấy lần check-in CUỐI CÙNG (gần nhất) để so sánh với ngày hiện tại
      // Vì user có thể check-in nhiều lần trong cùng một timesheet
      const lastCheckinTime = checkinAtArray[checkinAtArray.length - 1]; // Format: "YYYY-MM-DD HH:mm:ss"
      const lastCheckinDateStr = lastCheckinTime.split(' ')[0]; // "YYYY-MM-DD"
      
      // Lấy timezone của location để so sánh ngày chính xác
      let locationTimezone = cachedTimezone || 'Asia/Ho_Chi_Minh'; // Default hoặc dùng cached
      
      // Nếu chưa có cached timezone, query cho từng timesheet
      if (!cachedTimezone) {
        try {
          const locationResult = await this.dataSource.query(
            `SELECT timezone, address FROM locations WHERE id = ? AND tenant_id = ? LIMIT 1`,
            [timesheet.location_id, tenant_id]
          );
          if (locationResult && locationResult[0]) {
            const tz = locationResult[0].timezone?.trim();
            if (tz) {
              // Nếu là offset format, cần detect timezone name từ address
              if (tz.match(/^[+-]\d{2}:\d{2}$/)) {
                if (locationResult[0].address) {
                  const detectedTz = this.getTimezoneFromAddress(locationResult[0].address);
                  if (detectedTz) {
                    locationTimezone = detectedTz;
                  }
                }
              } else {
                locationTimezone = tz;
              }
            }
          }
        } catch (error) {
          // Fallback to default timezone
          console.log('Could not get location timezone, using default:', error.message);
        }
      }
      
      // Lấy ngày hiện tại theo timezone của location
      const todayInLocationTz = this.formatLocalTime(now, locationTimezone).split(' ')[0];
      
      console.log(`🔍 Comparing dates: last_checkin_date=${lastCheckinDateStr}, today_in_tz=${todayInLocationTz}, timezone=${locationTimezone}, match=${lastCheckinDateStr === todayInLocationTz}`);
      
      // So sánh ngày check-in CUỐI CÙNG với ngày hiện tại (cùng timezone)
      if (lastCheckinDateStr === todayInLocationTz) {
        console.log(`✅ Found active timesheet: ${timesheet.id}`);
        return timesheet;
      }
    }
    
    // Không tìm thấy timesheet nào trong ngày hiện tại với location_id đã chỉ định
    // Fallback: Nếu có location_id và không tìm thấy, thử tìm không có location_id filter
    // (trường hợp user check-in ở location này nhưng checkout request không có location_id)
    if (location_id && timesheets.length > 0) {
      console.log(`⚠️ Not found with location_id=${location_id}, trying without location filter...`);
      // Đã có timesheets từ query ban đầu, chỉ cần filter lại theo ngày
      // (không cần query lại vì đã có sẵn)
    }
    
    console.log(`❌ No active timesheet found for today`);
    return null;
  }

  async validateLocationAndGPS(tenant_id: string, location_id: string, latitude: number, longitude: number, user_id?: string, role_name?: string) {
    // Xác định role - chỉ check GPS cho therapist và artist
    const normalizedRole = role_name ? role_name.toLowerCase().trim() : '';
    const isTherapist = normalizedRole.includes('therapist') || normalizedRole.includes('artist');
    
    // Chỉ validate GPS coordinates và get enhanced GPS cho therapist và artist
    let enhancedGPS: any = { accuracy: 50 }; // Default cho non-therapist
    if (isTherapist) {
      this.validateGPSCoordinates(latitude, longitude);
      
      // Get enhanced GPS coordinates with accuracy info
      enhancedGPS = await this.getEnhancedGPSCoordinates(latitude, longitude);
      
      // Log accuracy for debugging
      console.log(`GPS Accuracy: ${enhancedGPS.accuracy}m, Source: ${enhancedGPS.source}, High Accuracy: ${enhancedGPS.isHighAccuracy}`);
    }

    // Query location - chỉ tính distance cho therapist và artist
    let result;
    if (isTherapist) {
      // Query với distance calculation cho therapist
      try {
        result = await this.dataSource.query(`
          SELECT 
            l.id,
            l.name,
            l.status,
            l.business_hours,
            l.tenant_id,
            l.address as full_address,
            l.timezone,
            l.lat as column_lat,
            l.long as column_lng,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.street')) as street,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.city')) as city,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.district')) as district,
            COALESCE(JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.province')), JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.state'))) as province,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.country')) as country,
            COALESCE(
              NULLIF(JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.latitude')) + 0, 0),
              l.lat
            ) as location_lat,
            COALESCE(
              NULLIF(JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.longitude')) + 0, 0),
              l.long
            ) as location_lng,
            COALESCE(JSON_EXTRACT(l.address, '$.radius_m') + 0, 500) as radius_m,
            (
              6371000 * acos(
                cos(radians(?)) * cos(radians(COALESCE(
                  NULLIF(JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.latitude')) + 0, 0),
                  l.lat
                ))) * 
                cos(radians(COALESCE(
                  NULLIF(JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.longitude')) + 0, 0),
                  l.long
                )) - radians(?)) + 
                sin(radians(?)) * sin(radians(COALESCE(
                  NULLIF(JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.latitude')) + 0, 0),
                  l.lat
                )))
              )
            ) as distance_meters
          FROM locations l
          WHERE BINARY l.id = BINARY ? 
            AND l.tenant_id = ?
          LIMIT 1
        `, [latitude, longitude, latitude, location_id, tenant_id]);
      } catch (columnError) {
        console.log('Note: lat/long columns not found in validateLocationAndGPS, using JSON address only');
        result = await this.dataSource.query(`
          SELECT 
            l.id,
            l.name,
            l.status,
            l.business_hours,
            l.tenant_id,
            l.address as full_address,
            l.timezone,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.street')) as street,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.city')) as city,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.district')) as district,
            COALESCE(JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.province')), JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.state'))) as province,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.country')) as country,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.latitude')) + 0 as location_lat,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.longitude')) + 0 as location_lng,
            COALESCE(JSON_EXTRACT(l.address, '$.radius_m') + 0, 500) as radius_m,
            (
              6371000 * acos(
                cos(radians(?)) * cos(radians(JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.latitude')) + 0)) * 
                cos(radians(JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.longitude')) + 0) - radians(?)) + 
                sin(radians(?)) * sin(radians(JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.latitude')) + 0))
              )
            ) as distance_meters
          FROM locations l
          WHERE BINARY l.id = BINARY ? 
            AND l.tenant_id = ?
          LIMIT 1
        `, [latitude, longitude, latitude, location_id, tenant_id]);
      }
    } else {
      // Query không tính distance cho các role khác (nhanh hơn)
      try {
        result = await this.dataSource.query(`
          SELECT 
            l.id,
            l.name,
            l.status,
            l.business_hours,
            l.tenant_id,
            l.address as full_address,
            l.timezone,
            l.lat as column_lat,
            l.long as column_lng,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.street')) as street,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.city')) as city,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.district')) as district,
            COALESCE(JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.province')), JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.state'))) as province,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.country')) as country,
            COALESCE(
              NULLIF(JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.latitude')) + 0, 0),
              l.lat
            ) as location_lat,
            COALESCE(
              NULLIF(JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.longitude')) + 0, 0),
              l.long
            ) as location_lng,
            COALESCE(JSON_EXTRACT(l.address, '$.radius_m') + 0, 500) as radius_m,
            0 as distance_meters
          FROM locations l
          WHERE BINARY l.id = BINARY ? 
            AND l.tenant_id = ?
          LIMIT 1
        `, [location_id, tenant_id]);
      } catch (columnError) {
        result = await this.dataSource.query(`
          SELECT 
            l.id,
            l.name,
            l.status,
            l.business_hours,
            l.tenant_id,
            l.address as full_address,
            l.timezone,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.street')) as street,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.city')) as city,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.district')) as district,
            COALESCE(JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.province')), JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.state'))) as province,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.country')) as country,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.latitude')) + 0 as location_lat,
            JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.longitude')) + 0 as location_lng,
            COALESCE(JSON_EXTRACT(l.address, '$.radius_m') + 0, 500) as radius_m,
            0 as distance_meters
          FROM locations l
          WHERE BINARY l.id = BINARY ? 
            AND l.tenant_id = ?
          LIMIT 1
        `, [location_id, tenant_id]);
      }
    }
    
    if (!result || result.length === 0) {
      throw new HttpException('Location not found or access denied', HttpStatus.NOT_FOUND);
    }

    const location = result[0];
    
    // Validate location belongs to tenant
    if (location.tenant_id !== tenant_id) {
      throw new HttpException('Location does not belong to your tenant', HttpStatus.FORBIDDEN);
    }
    
    // Validate location is active
    if (location.status !== 'active' && location.status !== 'ACTIVE') {
      throw new HttpException('Location is not active', HttpStatus.BAD_REQUEST);
    }

    // Validate user belongs to tenant (if user_id provided)
    if (user_id) {
      await this.validateUserBelongsToTenant(user_id, tenant_id, role_name);
    }

    // Chỉ auto-geocode và check distance cho therapist và artist
    let locationLat = location.location_lat;
    let locationLng = location.location_lng;
    const radiusM = location.radius_m || 100;
    let skipDistanceCheck = !isTherapist; // Bỏ qua check distance cho các role khác therapist
    
    if (isTherapist) {
      // Auto-geocode if coordinates are missing (chỉ cho therapist)
      const needsGeocoding = (!locationLat || !locationLng || 
        locationLat === 0 || locationLng === 0 || 
        isNaN(locationLat) || isNaN(locationLng));
      
      if (needsGeocoding) {
        console.log(`📍 Location ${location_id} missing coordinates, auto-geocoding...`);
        try {
          const geocodedCoords = await this.autoGeocodeLocation(tenant_id, location_id);
          locationLat = geocodedCoords.latitude;
          locationLng = geocodedCoords.longitude;
          console.log(`✅ Auto-geocoded location: ${locationLat}, ${locationLng}`);
        } catch (geocodeError) {
          console.error('Auto-geocoding failed, skip distance check:', geocodeError);
          // Không chặn check-in: bỏ qua kiểm tra khoảng cách khi không thể geocode
          skipDistanceCheck = true;
        }
      }
    }

    // Use distance calculated by MySQL or fallback to JavaScript calculation
    // Chỉ check distance cho role "therapist" và "artist" với 100m, các role khác không check
    const distanceInMeters = (!isTherapist || skipDistanceCheck)
      ? 0
      : (location.distance_meters || this.calculateDistance(latitude, longitude, locationLat, locationLng));

    if (!skipDistanceCheck && isTherapist && (isNaN(locationLat) || isNaN(locationLng))) {
      throw new HttpException('Location coordinates not configured', HttpStatus.BAD_REQUEST);
    }

    // SECURITY: Check for suspicious distance patterns - chỉ cho therapist và artist
    if (!skipDistanceCheck && isTherapist && distanceInMeters > 50000) {
      // Build full address string for better error message
      const fullAddress = [
        location.street,
        location.district,
        location.city,
        location.province,
        location.country
      ].filter(Boolean).join(', ');

      throw new HttpException(
        {
          success: false,
          message: `Distance too far (${Math.round(distanceInMeters/1000)}km). Please check your location again.`,
          details: {
            current_distance: Math.round(distanceInMeters),
            allowed_radius: isTherapist ? 100 : radiusM,
            location_name: location.name,
            location_address: fullAddress,
            user_coordinates: { latitude, longitude },
            location_coordinates: { latitude: locationLat, longitude: locationLng },
            security_warning: 'Distance too far - possible fake location'
          }
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    // Check if user is within allowed radius with tolerance for GPS accuracy
    // Chỉ check distance cho role "therapist" và "artist" với 100m, các role khác không check
    const toleranceMeters = enhancedGPS.accuracy || 50; // Add tolerance based on GPS accuracy
    // Với therapist và artist, luôn dùng 100m làm radius
    const effectiveRadius = isTherapist ? (100 + toleranceMeters) : (radiusM + toleranceMeters);
    
    if (isTherapist) {
      console.log(`🔍 Role check - role_name: ${role_name}, isTherapist/Artist: ${isTherapist}, distance: ${distanceInMeters}m, radius: 100m`);
    }
    
    if (isTherapist && !skipDistanceCheck) {
      if (distanceInMeters > effectiveRadius) {
        // Build full address string for better error message
        const fullAddress = [
          location.street,
          location.district,
          location.city,
          location.province,
          location.country
        ].filter(Boolean).join(', ');

        throw new HttpException(
          {
            success: false,
            message: `You are outside the allowed radius`,
            details: {
              current_distance: Math.round(distanceInMeters),
              allowed_radius: isTherapist ? 100 : radiusM,
              effective_radius: Math.round(effectiveRadius),
              gps_accuracy: Math.round(enhancedGPS.accuracy),
              tolerance_applied: Math.round(toleranceMeters),
              location_name: location.name,
              location_address: fullAddress,
              user_coordinates: { latitude, longitude },
              location_coordinates: { latitude: locationLat, longitude: locationLng },
              gps_source: enhancedGPS.source,
              is_high_accuracy: enhancedGPS.isHighAccuracy
            }
          },
          HttpStatus.BAD_REQUEST,
        );
      }
    }

    return {
      id: location.id,
      name: location.name,
      status: location.status,
      business_hours: location.business_hours,
      timezone: location.timezone,
      address: {
        full: location.full_address,
        street: location.street,
        district: location.district,
        city: location.city,
        province: location.province,
        country: location.country
      },
      coordinates: {
      latitude: locationLat,
        longitude: locationLng
      },
      radius_m: radiusM,
      distance_meters: Math.round(distanceInMeters),
      // Chỉ check distance cho role "therapist", các role khác luôn true
      is_within_radius: !isTherapist ? true : (distanceInMeters <= effectiveRadius),
      gps_info: {
        accuracy: Math.round(enhancedGPS.accuracy),
        source: enhancedGPS.source,
        is_high_accuracy: enhancedGPS.isHighAccuracy,
        tolerance_applied: Math.round(toleranceMeters),
        effective_radius: Math.round(effectiveRadius),
        skip_distance_check: skipDistanceCheck
      }
    };
  }

  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371000; // Earth's radius in meters
    const dLat = this.toRadians(lat2 - lat1);
    const dLon = this.toRadians(lon2 - lon1);
    
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Distance in meters
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  private calculateWorkingHours(checkin_at: Date, checkout_at: Date | null): number {
    if (!checkout_at) {
      checkout_at = new Date();
    }

    const diffMs = checkout_at.getTime() - checkin_at.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);
    
    // Round to nearest 0.25 hours (15 minutes)
    return Math.round(diffHours * 4) / 4;
  }

  private generateUUID(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  private validateUUID(uuid: string): boolean {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
  }

  private getDeviceName(userAgent?: string): string {
    if (userAgent) {
      // Parse User-Agent để lấy thông tin device
      if (userAgent.includes('Mobile')) return 'Mobile Device';
      if (userAgent.includes('Tablet')) return 'Tablet';
      if (userAgent.includes('Chrome')) return 'Chrome Browser';
      if (userAgent.includes('Firefox')) return 'Firefox Browser';
      if (userAgent.includes('Safari')) return 'Safari Browser';
    }
    return 'Web Browser';
  }

  private getSourceIP(): string {
    // Có thể lấy từ request headers (X-Forwarded-For, X-Real-IP)
    return '127.0.0.1';
  }

  /**
   * Get total working hours for a user
   */
  async getTotalWorkingHours(tenantId: number, userId: string, fromDate?: string, toDate?: string) {
    let query = `
      SELECT 
        SUM(CASE 
          WHEN JSON_EXTRACT(checkout_at, "$[0]") IS NOT NULL 
          THEN TIMESTAMPDIFF(MINUTE, JSON_EXTRACT(checkin_at, "$[0]"), JSON_EXTRACT(checkout_at, "$[0]")) / 60.0 
          ELSE TIMESTAMPDIFF(MINUTE, JSON_EXTRACT(checkin_at, "$[0]"), NOW()) / 60.0 
        END) as total_hours,
        COUNT(*) as total_sessions,
        AVG(CASE 
          WHEN JSON_EXTRACT(checkout_at, "$[0]") IS NOT NULL 
          THEN TIMESTAMPDIFF(MINUTE, JSON_EXTRACT(checkin_at, "$[0]"), JSON_EXTRACT(checkout_at, "$[0]")) / 60.0 
          ELSE TIMESTAMPDIFF(MINUTE, JSON_EXTRACT(checkin_at, "$[0]"), NOW()) / 60.0 
        END) as average_hours_per_session
      FROM timesheet 
      WHERE tenant_id = ? AND user_id = ?
    `;
    
    const params = [tenantId, userId];
    
    if (fromDate && toDate) {
      // Sử dụng giờ hệ thống - không convert timezone
      query += ` AND DATE(JSON_UNQUOTE(JSON_EXTRACT(checkin_at, "$[0]"))) BETWEEN ? AND ?`;
      params.push(fromDate, toDate);
    }
    
    const result = await this.dataSource.query(query, params);
    
    return {
      user_id: userId,
      total_hours: result[0]?.total_hours || 0,
      total_sessions: result[0]?.total_sessions || 0,
      average_hours_per_session: result[0]?.average_hours_per_session || 0,
      period: fromDate && toDate ? { from: fromDate, to: toDate } : 'all_time'
    };
  }

  /**
   * Get check-in data from database
   */
  async getCheckinData(
    tenantId?: number, 
    page: number = 1, 
    perPage: number = 25, 
    employeeName?: string, 
    locationName?: string,
    user_role?: string,
    user_id?: string,
    filter_user_id?: string,
    filter_location_id?: string,
    year?: number,
    month?: number,
    from?: string,
    to?: string
  ) {
    const qb = this.timesheetRepo
      .createQueryBuilder('t')
      .leftJoin('employee_profiles', 'ep', 'BINARY ep.id = BINARY t.user_id')
      .leftJoin('admins', 'a', 'BINARY a.id = BINARY t.user_id')
      // Prefer stored role_name on timesheet; optionally resolve via roles_2 using employee_profiles.new_role_id if needed
      .leftJoin('roles_2', 'r2', 'BINARY r2.id = BINARY ep.new_role_id');

    // Bắt buộc lọc theo tenant
    if (!tenantId || Number(tenantId) <= 0) {
      throw new Error('X-Tenant-Id is required');
    }
    qb.where('t.tenant_id = :tenantId', { tenantId });

    // Add filters for employee name and location name
    if (employeeName && employeeName.trim()) {
      qb.andWhere(
        '(t.firstname COLLATE utf8mb4_unicode_ci LIKE :employeeName COLLATE utf8mb4_unicode_ci OR t.lastname COLLATE utf8mb4_unicode_ci LIKE :employeeName COLLATE utf8mb4_unicode_ci OR CONCAT(t.firstname, " ", t.lastname) COLLATE utf8mb4_unicode_ci LIKE :employeeName COLLATE utf8mb4_unicode_ci)',
        { employeeName: `%${employeeName.trim()}%` }
      );
    }

    if (locationName && locationName.trim()) {
      qb.andWhere('t.location_name COLLATE utf8mb4_unicode_ci LIKE :locationName COLLATE utf8mb4_unicode_ci', { 
        locationName: `%${locationName.trim()}%` 
      });
    }

    // Add filter for specific user_id
    if (filter_user_id && filter_user_id.trim()) {
      qb.andWhere('BINARY t.user_id = BINARY :filterUserId', { 
        filterUserId: filter_user_id.trim() 
      });
    }

    // Add filter for specific location_id
    if (filter_location_id && filter_location_id.trim()) {
      qb.andWhere('BINARY t.location_id = BINARY :filterLocationId', { 
        filterLocationId: filter_location_id.trim() 
      });
    }

    // LƯU Ý: Không filter date ở SQL level dựa trên checkin_at array
    // Vì mảng checkin_at có thể chứa tất cả check-in trong cả năm (từ tháng 1 -> 12),
    // nên việc check một số phần tử đầu sẽ bỏ sót records.
    // Thay vào đó, sẽ filter chính xác ở application level sau khi load data.
    // 
    // Các filter khác (user_id, location_id, tenant_id) vẫn được áp dụng ở SQL level
    // để giảm số lượng records cần xử lý.

    // Query tất cả records (không paginate trong SQL) để group đúng
    // Sau đó mới paginate sau khi group
    const rows = await qb
      .select([
        't.id as timesheet_id',
        't.user_id',
        't.firstname',
        't.lastname',
        'COALESCE(t.new_role_id, ep.new_role_id) as new_role_id',
        'COALESCE(t.role_name, r2.name) as role_name',
        't.location_id as location_id',
        't.location_name',
        't.checkin_at',
        't.checkout_at',
        't.checkin_lat',
        't.checkin_lng',
        't.email',
        't.total_hours',
        't.created_at',
        't.status',
        'a.name as admin_name',
        'a.email as admin_email'
      ])
      .orderBy('t.created_at', 'DESC')
      .getRawMany();

    console.log('Query results count:', rows.length);
    if (filter_user_id || employeeName) {
      console.log('User filter applied - records by location:', 
        rows.reduce((acc, r) => {
          const locationId = r.location_id || r.t_location_id;
          const key = `${r.t_user_id}_${locationId || 'null'}`;
          acc[key] = (acc[key] || 0) + 1;
          return acc;
        }, {})
      );
      // Debug: log location_id của từng record
      rows.forEach((r, idx) => {
        console.log(`Record ${idx}: location_id =`, r.location_id, 't_location_id =', r.t_location_id, 'timesheet_id =', r.timesheet_id);
      });
    }

    // Format time helper - parse trực tiếp từ string để tránh convert timezone
    const formatHMSTimes = (arr: any[]) => arr.map((time: string) => {
      // Nếu time là string format "YYYY-MM-DD HH:mm:ss", parse trực tiếp
      if (typeof time === 'string' && time.match(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/)) {
        // Parse trực tiếp từ string để giữ nguyên giờ hệ thống
        const parts = time.split(' ');
        const datePart = parts[0]; // "YYYY-MM-DD"
        const timePart = parts[1]; // "HH:mm:ss"
        return timePart; // Trả về phần giờ trực tiếp
      }
      // Fallback: dùng Date object nếu format khác
      const d = new Date(time);
      return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}:${d.getSeconds().toString().padStart(2, '0')}`;
    });

    // Tính toán khoảng thời gian filter BÊN NGOÀI vòng lặp (nếu có)
    // Ưu tiên filter theo month nếu được truyền; nếu không có month thì mới dùng from/to
    const dateRanges: Array<{ start: Date; end: Date }> = [];
    
    if (month) {
      // Tính từ đầu tháng đến đầu tháng sau (để dùng < thay vì <=)
      // Nếu chỉ có month mà không có year, sử dụng năm hiện tại
      const finalYear = year || new Date().getFullYear();
      const startDate = new Date(finalYear, month - 1, 1, 0, 0, 0, 0); // month - 1 vì JS month là 0-indexed
      const endDate = new Date(finalYear, month, 1, 0, 0, 0, 0); // Đầu tháng sau
      dateRanges.push({ start: startDate, end: endDate });
      console.log('Filter by year/month:', { year: finalYear, month, start: startDate, end: endDate });
    }
    if (from && to) {
      const startDate = new Date(from);
      const endDateObj = new Date(to);
      endDateObj.setDate(endDateObj.getDate() + 1); // Thêm 1 ngày để dùng < thay vì <=
      dateRanges.push({ start: startDate, end: endDateObj });
      console.log('Filter by from/to:', { from, to, start: startDate, end: endDateObj });
    }

    // Group logic:
    // - Luôn group theo user_id + location_id để mỗi location là 1 record riêng
    // - Khi có filter user_id hoặc employee_name, vẫn group theo user_id + location_id để trả về tất cả location của user
    const groupedMap = new Map<string, any>();
    
    rows.forEach(record => {
      const checkinTimes = record.t_checkin_at ? 
        (typeof record.t_checkin_at === 'string' ? JSON.parse(record.t_checkin_at) : record.t_checkin_at) : [];
      const checkoutTimes = record.t_checkout_at ? 
        (typeof record.t_checkout_at === 'string' ? JSON.parse(record.t_checkout_at) : record.t_checkout_at) : [];

      // Tạo key để group: user_id + location_id (luôn group theo cả 2 để mỗi location là 1 record)
      // Nếu location_id là null/undefined, dùng timesheet_id để phân biệt các records
      // TypeORM có thể trả về với prefix t_ hoặc không, nên kiểm tra cả 2
      const locationId = record.location_id || record.t_location_id;
      const groupKey = locationId 
        ? `${record.t_user_id}_${locationId}` 
        : `${record.t_user_id}_${record.timesheet_id}`; // Dùng timesheet_id nếu không có location_id
      
      if (!groupedMap.has(groupKey)) {
        // Tạo record mới cho group này
        groupedMap.set(groupKey, {
          timesheet_id: record.timesheet_id, // Lấy timesheet_id đầu tiên
          user_id: record.t_user_id,
          user_name: record.a_admin_name || `${record.t_firstname} ${record.t_lastname}`.trim(),
          email: record.a_admin_email || record.t_email,
          new_role_id: record.new_role_id,
          role_name: record.role_name || 'Unknown',
          location_id: locationId,
          location_name: record.t_location_name,
          total_hours: 0,
          status: record.t_status || 'ACTIVE',
          created_at: record.t_created_at,
          schedule: {}
        });
      }

      const groupedRecord = groupedMap.get(groupKey);
      
      // Cộng dồn total_hours từ tất cả timesheet của user tại location này
      groupedRecord.total_hours += (record.t_total_hours || 0);
      
      // Xử lý schedule: thêm tất cả checkin và checkout times riêng lẻ vào mảng, group theo ngày
      // Format: mảng các thời gian riêng lẻ ["HH:mm:ss", "HH:mm:ss", ...]
      const allTimes = [...checkinTimes, ...checkoutTimes];
      
      allTimes.forEach((timeStr: string) => {
        // Parse datetime string trực tiếp để tránh convert timezone
        let dateKey: string;
        let dateOnly: Date;
        
        // Nếu time là string format "YYYY-MM-DD HH:mm:ss", parse trực tiếp
        if (typeof timeStr === 'string' && timeStr.match(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/)) {
          // Parse trực tiếp từ string để giữ nguyên giờ hệ thống
          const parts = timeStr.split(' ');
          const datePart = parts[0]; // "YYYY-MM-DD"
          dateKey = datePart;
          // Parse date từ string "YYYY-MM-DD"
          const [yearStr, monthStr, dayStr] = datePart.split('-');
          dateOnly = new Date(parseInt(yearStr), parseInt(monthStr) - 1, parseInt(dayStr));
        } else {
          // Fallback: dùng Date object nếu format khác
          const date = new Date(timeStr);
          
          // Kiểm tra nếu date không hợp lệ
          if (isNaN(date.getTime())) {
            console.warn('Invalid date string:', timeStr);
            return;
          }
          
          dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate());
          dateKey = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;
        }
        
        // Filter theo khoảng thời gian nếu có (có thể có nhiều khoảng)
        if (dateRanges.length > 0) {
          // Kiểm tra xem date có nằm trong BẤT KỲ khoảng thời gian nào không
          let isInRange = false;
          for (const range of dateRanges) {
            const startDateOnly = new Date(range.start.getFullYear(), range.start.getMonth(), range.start.getDate());
            const endDateOnly = new Date(range.end.getFullYear(), range.end.getMonth(), range.end.getDate());
            
            if (dateOnly >= startDateOnly && dateOnly < endDateOnly) {
              isInRange = true;
              break;
            }
          }
          
          // Nếu không nằm trong bất kỳ khoảng nào, bỏ qua
          if (!isInRange) {
            return; // Bỏ qua times ngoài tất cả các khoảng thời gian filter
          }
        }
        
        if (!groupedRecord.schedule[dateKey]) {
          groupedRecord.schedule[dateKey] = {
            times: [],
            status: record.t_status || 'ACTIVE'
          };
        }
        
        // Thêm time vào mảng times của ngày đó (format HH:mm:ss)
        // KHÔNG check duplicate vì có thể có nhiều lần checkin/checkout cùng giờ (ví dụ: checkin 10:00:00, checkout 10:00:00)
        const timeOnly = formatHMSTimes([timeStr])[0];
        groupedRecord.schedule[dateKey].times.push(timeOnly);
      });
    });

    // Convert map thành array và sort schedule theo ngày
    const data = Array.from(groupedMap.values()).map(record => {
      // Sort schedule keys (dates) và sort times trong mỗi ngày
      // CHỈ giữ lại các ngày có times VÀ trong khoảng thời gian filter (nếu có)
      const sortedSchedule: any = {};
      Object.keys(record.schedule)
        .filter(dateKey => {
          // Kiểm tra ngày có times
          if (!record.schedule[dateKey].times || record.schedule[dateKey].times.length === 0) {
            return false;
          }
          
          // Nếu có filter, kiểm tra ngày có trong BẤT KỲ khoảng thời gian nào không
          if (dateRanges.length > 0) {
            // Parse dateKey (format: "YYYY-MM-DD") thành Date
            const [yearStr, monthStr, dayStr] = dateKey.split('-');
            const dateOnly = new Date(parseInt(yearStr), parseInt(monthStr) - 1, parseInt(dayStr)); // month - 1 vì JS month là 0-indexed
            
            // Kiểm tra xem date có nằm trong BẤT KỲ khoảng thời gian nào không
            let isInRange = false;
            for (const range of dateRanges) {
              const startDateOnly = new Date(range.start.getFullYear(), range.start.getMonth(), range.start.getDate());
              const endDateOnly = new Date(range.end.getFullYear(), range.end.getMonth(), range.end.getDate());
              
              if (dateOnly >= startDateOnly && dateOnly < endDateOnly) {
                isInRange = true;
                break;
              }
            }
            
            // Nếu không nằm trong bất kỳ khoảng nào, bỏ qua
            if (!isInRange) {
              console.log('Filtering out dateKey from schedule:', {
                dateKey,
                dateOnly: dateOnly.toISOString().split('T')[0],
                dateRanges: dateRanges.map(r => ({
                  start: new Date(r.start.getFullYear(), r.start.getMonth(), r.start.getDate()).toISOString().split('T')[0],
                  end: new Date(r.end.getFullYear(), r.end.getMonth(), r.end.getDate()).toISOString().split('T')[0]
                }))
              });
              return false; // Bỏ qua ngày ngoài tất cả các khoảng thời gian
            }
          }
          
          return true;
        })
        .sort((a, b) => new Date(b).getTime() - new Date(a).getTime()) // Sort dates DESC
        .forEach(dateKey => {
          sortedSchedule[dateKey] = {
            times: record.schedule[dateKey].times.sort(), // Sort times ASC
            status: record.schedule[dateKey].status
          };
        });
      
      return {
        ...record,
        schedule: sortedSchedule
      };
    });

    // Loại bỏ record có schedule rỗng khi filter theo khoảng thời gian (đặc biệt khi dùng month)
    const filteredData = data.filter(rec => rec.schedule && Object.keys(rec.schedule).length > 0);

    // Total count sau khi group và lọc
    const groupedTotal = filteredData.length;
    
    // Paginate sau khi group và lọc
    const offset = (page - 1) * perPage;
    const paginatedData = filteredData.slice(offset, offset + perPage);
    
    return {
      data: paginatedData,
      total: groupedTotal,
      page: page,
      perPage: perPage,
      totalPages: Math.ceil(groupedTotal / perPage)
    };
  }

  /**
   * Get check-out data from database
   */
  async getCheckoutData(tenantId: number) {
    // Validate tenant_id
    if (!tenantId || Number(tenantId) <= 0) {
      throw new HttpException('tenant_id is required', HttpStatus.BAD_REQUEST);
    }

    const qb = this.timesheetRepo
      .createQueryBuilder('t')
      .leftJoin('employee_profiles', 'ep', 'BINARY ep.id = BINARY t.user_id')
      .leftJoin('admins', 'a', 'BINARY a.id = BINARY t.user_id')
      .leftJoin('roles_2', 'r2', 'BINARY r2.id = BINARY ep.new_role_id')
      .where('t.tenant_id = :tenantId', { tenantId })
      .andWhere('t.checkout_at IS NOT NULL'); // Only records with checkout data

    const timesheets = await qb
      .select([
        't.id',
        't.user_id',
        't.firstname',
        't.lastname',
        'COALESCE(t.new_role_id, ep.new_role_id) as new_role_id',
        't.location_name',
        't.checkin_at',
        't.checkout_at',
        't.checkin_lat',
        't.checkin_lng',
        't.checkout_lat',
        't.checkout_lng',
        't.email',
        't.total_hours',
        't.created_at',
        'COALESCE(t.role_name, r2.name) as role_name',
        'a.name as admin_name',
        'a.email as admin_email'
      ])
      .orderBy('t.created_at', 'DESC')
      .limit(100)
      .getRawMany();

    return timesheets.map(record => ({
      id: record.t_id,
      user_id: record.t_user_id,
      user_name: record.a_admin_name || `${record.t_firstname} ${record.t_lastname}`,
      email: record.a_admin_email || record.t_email,
      new_role_id: record.new_role_id,
      role_name: record.role_name || 'Unknown', // Use role name directly from timesheet
      location_name: record.t_location_name,
      checkin_times: record.t_checkin_at, // Array of checkin times
      checkout_times: record.t_checkout_at, // Array of checkout times
      checkin_locations: (typeof record.t_checkin_lat === 'string' ? JSON.parse(record.t_checkin_lat) : record.t_checkin_lat).map((lat, index) => ({
        latitude: lat,
        longitude: (typeof record.t_checkin_lng === 'string' ? JSON.parse(record.t_checkin_lng) : record.t_checkin_lng)[index]
      })),
      checkout_locations: record.t_checkout_lat ? (typeof record.t_checkout_lat === 'string' ? JSON.parse(record.t_checkout_lat) : record.t_checkout_lat).map((lat, index) => ({
        latitude: lat,
        longitude: (typeof record.t_checkout_lng === 'string' ? JSON.parse(record.t_checkout_lng) : record.t_checkout_lng)[index]
      })) : [],
      total_hours: record.t_total_hours || this.calculateWorkingHours(
        new Date((typeof record.t_checkin_at === 'string' ? JSON.parse(record.t_checkin_at) : record.t_checkin_at)[0]), 
        record.t_checkout_at ? new Date((typeof record.t_checkout_at === 'string' ? JSON.parse(record.t_checkout_at) : record.t_checkout_at)[(typeof record.t_checkout_at === 'string' ? JSON.parse(record.t_checkout_at) : record.t_checkout_at).length - 1]) : null
      ),
      created_at: record.t_created_at,
    }));
  }

  /**
   * Tạo S3Client với cấu hình mới nhất
   */
  private getS3Client(): S3Client {
    // Đọc từ ConfigService, fallback về process.env
    const region = this.configService.get<string>('VSTORAGE_REGION') || process.env.VSTORAGE_REGION || 'hcm04';
    let endpoint = this.configService.get<string>('VSTORAGE_ENDPOINT') || process.env.VSTORAGE_ENDPOINT || 'https://hcm04.vstorage.vngcloud.vn';
    const accessKey = this.configService.get<string>('VSTORAGE_ACCESS_KEY') || process.env.VSTORAGE_ACCESS_KEY;
    const secretKey = this.configService.get<string>('VSTORAGE_SECRET_KEY') || process.env.VSTORAGE_SECRET_KEY;
    const bucket = this.configService.get<string>('VSTORAGE_BUCKET') || process.env.VSTORAGE_BUCKET || 'komo';

    // Đảm bảo endpoint không có trailing slash
    endpoint = endpoint.replace(/\/$/, '');

    // Log để debug (không log secret key)
    console.log('VNG Cloud Storage Config:', {
      region,
      endpoint,
      bucket,
      hasAccessKey: !!accessKey,
      hasSecretKey: !!secretKey,
      accessKeyLength: accessKey?.length || 0,
    });

    if (!accessKey || !secretKey) {
      const errorMsg = `VNG Cloud Storage credentials not configured. Access Key: ${accessKey ? 'OK' : 'MISSING'}, Secret Key: ${secretKey ? 'OK' : 'MISSING'}. Please check VSTORAGE_ACCESS_KEY and VSTORAGE_SECRET_KEY environment variables.`;
      console.error(errorMsg);
      throw new HttpException(
        errorMsg,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    // Tạo https agent với SSL verification tắt (giống PHP service)
    const httpsAgent = new https.Agent({
      rejectUnauthorized: false,
    });

    // Sử dụng default fetch handler với custom agent
    // AWS SDK v3 sử dụng fetch API, nên cần set NODE_TLS_REJECT_UNAUTHORIZED=0 hoặc dùng custom agent
    return new S3Client({
      region: region,
      endpoint: endpoint,
      credentials: {
        accessKeyId: accessKey,
        secretAccessKey: secretKey,
      },
      forcePathStyle: false,
      // Note: AWS SDK v3 sử dụng fetch API, không hỗ trợ trực tiếp custom httpsAgent
      // Cần set environment variable NODE_TLS_REJECT_UNAUTHORIZED=0 hoặc dùng custom fetch
    });
  }

  /**
   * Upload file lên VNG Cloud Storage
   */
  private async uploadFileToVNGCloud(buffer: Buffer, folder: string = 'roster_exports', customFilename?: string): Promise<string> {
    // Đọc từ ConfigService, fallback về process.env
    const bucket = this.configService.get<string>('VSTORAGE_BUCKET') || process.env.VSTORAGE_BUCKET || 'komo';
    const region = this.configService.get<string>('VSTORAGE_REGION') || process.env.VSTORAGE_REGION || 'hcm04';
    let endpoint = this.configService.get<string>('VSTORAGE_ENDPOINT') || process.env.VSTORAGE_ENDPOINT || 'https://hcm04.vstorage.vngcloud.vn';
    const accessKey = this.configService.get<string>('VSTORAGE_ACCESS_KEY') || process.env.VSTORAGE_ACCESS_KEY;
    const secretKey = this.configService.get<string>('VSTORAGE_SECRET_KEY') || process.env.VSTORAGE_SECRET_KEY;
    
    // Đảm bảo endpoint không có trailing slash
    endpoint = endpoint.replace(/\/$/, '');
    
    // Sử dụng custom filename nếu có, nếu không dùng "Timesheet Report" + timestamp
    // Thay khoảng trắng bằng dấu gạch dưới để tránh lỗi URL encoding
    // Nếu customFilename đã có ngày tháng (format YYYY-MM-DD) thì không thêm timestamp
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
    let filename: string;
    if (customFilename) {
      const cleanedFilename = customFilename.replace(/\s+/g, '_');
      // Kiểm tra xem filename đã có format ngày tháng chưa (YYYY-MM-DD hoặc _YYYY-MM-DD)
      const hasDatePattern = /\d{4}-\d{2}-\d{2}/.test(cleanedFilename);
      filename = hasDatePattern 
        ? `${cleanedFilename}.xlsx`
        : `${cleanedFilename}_${timestamp}.xlsx`;
    } else {
      filename = `Timesheet_Report_${timestamp}.xlsx`;
    }
    const key = `${folder}/${filename}`;

    // Validate credentials
    if (!accessKey || !secretKey) {
      const errorMsg = `VNG Cloud Storage credentials not configured. Access Key: ${accessKey ? 'OK' : 'MISSING'}, Secret Key: ${secretKey ? 'OK' : 'MISSING'}. Please check VSTORAGE_ACCESS_KEY and VSTORAGE_SECRET_KEY environment variables.`;
      console.error(errorMsg);
      throw new HttpException(errorMsg, HttpStatus.INTERNAL_SERVER_ERROR);
    }

    // Tạo S3Client mới với credentials mới nhất
    const s3Client = this.getS3Client();

    console.log('Uploading file to VNG Cloud:', {
      bucket,
      region,
      endpoint,
      key,
      bufferSize: buffer.length,
      hasCredentials: !!(accessKey && secretKey),
    });

    try {
      // Thử upload với ACL public-read trước
      let command = new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: buffer,
        ContentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ACL: 'public-read',
      });

      try {
        const result = await s3Client.send(command);
        console.log('Upload successful with ACL:', {
          ETag: result.ETag,
          VersionId: result.VersionId,
        });
      } catch (aclError: any) {
        // Nếu ACL không được hỗ trợ, thử lại không có ACL
        console.warn('ACL public-read failed, trying without ACL:', {
          message: aclError.message,
          code: aclError.Code || aclError.code,
          name: aclError.name,
        });
        command = new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: buffer,
          ContentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        });
        const result = await s3Client.send(command);
        console.log('Upload successful without ACL:', {
          ETag: result.ETag,
          VersionId: result.VersionId,
        });
      }

      // Generate public URL
      let url: string;
      if (endpoint.includes(bucket)) {
        url = `${endpoint}/${key}`;
      } else {
        url = `https://${bucket}.${region}.vstorage.vngcloud.vn/${key}`;
      }

      console.log('File uploaded successfully:', url);
      return url;
    } catch (error: any) {
      const errorDetails = {
        message: error.message || 'Unknown error',
        name: error.name || 'Error',
        code: error.Code || error.code || 'UNKNOWN',
        $metadata: error.$metadata,
        stack: error.stack,
        bucket,
        region,
        endpoint,
        key,
        bufferSize: buffer.length,
      };
      
      console.error('Error uploading file to VNG Cloud:', errorDetails);
      
      // Extract more details from error if available
      let errorMessage = error.message || 'UnknownError';
      if (error.Code) {
        errorMessage = `${error.Code}: ${errorMessage}`;
      } else if (error.code) {
        errorMessage = `${error.code}: ${errorMessage}`;
      }
      
      throw new HttpException(
        `Lỗi khi upload file lên VNG Cloud: ${errorMessage}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Export Excel tổng hợp - Upload lên VNG Cloud và trả về URL
   */
  async exportComprehensiveExcel(tenantId: number, exportDto: any): Promise<string> {
    const { from, to, therapist_filter, location, user_ids, location_ids, month, year } = exportDto;
    
    console.log('Export Excel Debug:', {
      tenantId,
      from,
      to,
      month,
      year,
      user_ids,
      location_ids
    });
    
    // Lấy dữ liệu tổng hợp
    const [employeeSummary, locationSummary, violations, dailyDetails] = await Promise.all([
      this.getEmployeeWorkingHoursSummary(tenantId, from, to, user_ids, location_ids),
      this.getLocationWorkingHoursSummary(tenantId, from, to, location_ids),
      this.getViolationsSummary(tenantId, from, to, user_ids, location_ids),
      this.getDailyTimesheetDetailsWithNotes(tenantId, from, to, user_ids, location_ids)
    ]);

    console.log('Export Data Debug:', {
      employeeSummary: employeeSummary?.length || 0,
      locationSummary: locationSummary?.length || 0,
      violations: violations?.length || 0,
      dailyDetails: dailyDetails?.length || 0
    });

    // Tạo workbook với chỉ 1 sheet
    const workbook = XLSX.utils.book_new();

    // Tạo sheet duy nhất với chi tiết + tổng hợp
    const singleSheet = this.createSingleSheetWithSummary(
      dailyDetails, 
      employeeSummary, 
      locationSummary, 
      violations
    );
    XLSX.utils.book_append_sheet(workbook, singleSheet, 'Timesheet Report');

    // Tạo buffer từ workbook
    const excelBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    // Tạo tên file với thông tin tháng hoặc from/to
    let filenameSuffix = '';
    if (month) {
      const y = year || new Date().getFullYear();
      filenameSuffix = `_${y}-${month.toString().padStart(2, '0')}`;
    } else if (from && to && from !== '1970-01-01') {
      // Format from/to: YYYY-MM-DD_to_YYYY-MM-DD
      // Bỏ qua nếu from là giá trị mặc định 1970-01-01
      const fromFormatted = from.split('T')[0];
      const toFormatted = to.split('T')[0];
      filenameSuffix = `_${fromFormatted}_to_${toFormatted}`;
    } else {
      // Nếu không có month, from, to hoặc from là giá trị mặc định thì dùng ngày hiện tại: YYYY-MM-DD
      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = (now.getMonth() + 1).toString().padStart(2, '0');
      const day = now.getDate().toString().padStart(2, '0');
      filenameSuffix = `_${currentYear}-${currentMonth}-${day}`;
    }

    // Upload lên VNG Cloud Storage và trả về URL
    // Thay khoảng trắng bằng dấu gạch dưới để tránh lỗi URL encoding
    const url = await this.uploadFileToVNGCloud(excelBuffer, 'roster_exports', `Timesheet_Report${filenameSuffix}`);
    return url;
  }

  /**
   * Lấy tổng hợp giờ làm của nhân viên
   */
  private async getEmployeeWorkingHoursSummary(tenantId: number, from: string, to: string, user_ids?: string[], location_ids?: string[]) {
    let query = `
      SELECT 
        t.user_id,
        CONCAT(t.firstname, ' ', t.lastname) as employee_name,
        t.email,
        t.role_name,
        t.location_name,
        l.business_hours,
        COUNT(*) as total_sessions,
        SUM(COALESCE(t.total_hours, 0)) as total_hours,
        AVG(COALESCE(t.total_hours, 0)) as avg_hours_per_session,
        COUNT(CASE WHEN JSON_EXTRACT(t.checkout_at, "$[0]") IS NULL THEN 1 END) as incomplete_sessions
      FROM timesheet t
      LEFT JOIN locations l ON BINARY l.id = BINARY t.location_id AND l.tenant_id = CAST(t.tenant_id AS CHAR)
      WHERE t.tenant_id = ? 
        AND DATE(JSON_EXTRACT(t.checkin_at, "$[0]")) BETWEEN ? AND ?
    `;

    const params = [tenantId, from, to];
    
    console.log('Employee Summary Query:', query);
    console.log('Employee Summary Params:', params);

    if (user_ids && user_ids.length > 0) {
      query += ` AND t.user_id IN (${user_ids.map(() => '?').join(',')})`;
      params.push(...user_ids);
    }

    if (location_ids && location_ids.length > 0) {
      query += ` AND t.location_id IN (${location_ids.map(() => '?').join(',')})`;
      params.push(...location_ids);
    }

    query += ` GROUP BY t.user_id, t.firstname, t.lastname, t.email, t.role_name, t.location_name, l.business_hours
               ORDER BY total_hours DESC`;

    console.log('Final Employee Summary Query:', query);
    console.log('Final Employee Summary Params:', params);

    const result = await this.dataSource.query(query, params);
    console.log('Employee Summary Result:', result?.length || 0, 'records');
    
    return result;
  }

  /**
   * Lấy tổng hợp giờ làm theo location
   */
  private async getLocationWorkingHoursSummary(tenantId: number, from: string, to: string, location_ids?: string[]) {
    let query = `
      SELECT 
        t.location_id,
        t.location_name,
        l.business_hours,
        COUNT(DISTINCT t.user_id) as total_employees,
        COUNT(*) as total_sessions,
        SUM(COALESCE(t.total_hours, 0)) as total_hours,
        AVG(COALESCE(t.total_hours, 0)) as avg_hours_per_session
      FROM timesheet t
      LEFT JOIN locations l ON BINARY l.id = BINARY t.location_id AND l.tenant_id = CAST(t.tenant_id AS CHAR)
      WHERE t.tenant_id = ? 
        AND DATE(JSON_EXTRACT(t.checkin_at, "$[0]")) BETWEEN ? AND ?
    `;

    const params = [tenantId, from, to];

    if (location_ids && location_ids.length > 0) {
      query += ` AND t.location_id IN (${location_ids.map(() => '?').join(',')})`;
      params.push(...location_ids);
    }

    query += ` GROUP BY t.location_id, t.location_name, l.business_hours
               ORDER BY total_hours DESC`;

    return await this.dataSource.query(query, params);
  }

  /**
   * Lấy thống kê vi phạm (quên check-out, check-in trễ) - Sử dụng business_hours thực tế
   */
  private async getViolationsSummary(tenantId: number, from: string, to: string, user_ids?: string[], location_ids?: string[]) {
    // Lấy tất cả dữ liệu timesheet với business_hours
    let query = `
      SELECT 
        t.user_id,
        CONCAT(t.firstname, ' ', t.lastname) as employee_name,
        t.location_name,
        l.business_hours,
        JSON_EXTRACT(t.checkin_at, "$[0]") as checkin_time,
        JSON_EXTRACT(t.checkout_at, "$[0]") as checkout_time,
        DATE(JSON_EXTRACT(t.checkin_at, "$[0]")) as work_date,
        DAYOFWEEK(JSON_EXTRACT(t.checkin_at, "$[0]")) as day_of_week
      FROM timesheet t
      LEFT JOIN locations l ON BINARY l.id = BINARY t.location_id AND l.tenant_id = CAST(t.tenant_id AS CHAR)
      WHERE t.tenant_id = ? 
        AND DATE(JSON_EXTRACT(t.checkin_at, "$[0]")) BETWEEN ? AND ?
    `;

    const params = [tenantId, from, to];

    if (user_ids && user_ids.length > 0) {
      query += ` AND t.user_id IN (${user_ids.map(() => '?').join(',')})`;
      params.push(...user_ids);
    }

    if (location_ids && location_ids.length > 0) {
      query += ` AND t.location_id IN (${location_ids.map(() => '?').join(',')})`;
      params.push(...location_ids);
    }

    query += ` ORDER BY t.user_id, JSON_EXTRACT(t.checkin_at, "$[0]")`;

    const rawData = await this.dataSource.query(query, params);
    
    // Xử lý dữ liệu để tính vi phạm dựa trên business_hours thực tế
    return this.processViolationsWithBusinessHours(rawData);
  }

  /**
   * Lấy chi tiết timesheet hàng ngày
   */
  private async getDailyTimesheetDetails(tenantId: number, from: string, to: string, user_ids?: string[], location_ids?: string[]) {
    let query = `
      SELECT 
        DATE(JSON_EXTRACT(t.checkin_at, "$[0]")) as work_date,
        t.user_id,
        CONCAT(t.firstname, ' ', t.lastname) as employee_name,
        t.location_name,
        l.business_hours,
        TIME(JSON_EXTRACT(t.checkin_at, "$[0]")) as checkin_time,
        CASE 
          WHEN JSON_EXTRACT(t.checkout_at, "$[0]") IS NOT NULL 
          THEN TIME(JSON_EXTRACT(t.checkout_at, "$[0]"))
          ELSE NULL
        END as checkout_time,
        CASE 
          WHEN JSON_EXTRACT(t.checkout_at, "$[0]") IS NOT NULL 
          THEN TIMESTAMPDIFF(MINUTE, JSON_EXTRACT(t.checkin_at, "$[0]"), JSON_EXTRACT(t.checkout_at, "$[0]")) / 60.0 
          ELSE TIMESTAMPDIFF(MINUTE, JSON_EXTRACT(t.checkin_at, "$[0]"), NOW()) / 60.0 
        END as working_hours,
        CASE 
          WHEN JSON_EXTRACT(t.checkout_at, "$[0]") IS NULL THEN 'Chưa check-out'
          WHEN TIME(JSON_EXTRACT(t.checkin_at, "$[0]")) > '09:00:00' THEN 'Check-in trễ'
          WHEN JSON_EXTRACT(t.checkout_at, "$[0]") IS NOT NULL 
            AND TIME(JSON_EXTRACT(t.checkout_at, "$[0]")) < '17:00:00' THEN 'Check-out sớm'
          ELSE 'Bình thường'
        END as status
      FROM timesheet t
      LEFT JOIN locations l ON BINARY l.id = BINARY t.location_id AND l.tenant_id = CAST(t.tenant_id AS CHAR)
      WHERE t.tenant_id = ? 
        AND DATE(JSON_EXTRACT(t.checkin_at, "$[0]")) BETWEEN ? AND ?
    `;

    const params = [tenantId, from, to];

    if (user_ids && user_ids.length > 0) {
      query += ` AND t.user_id IN (${user_ids.map(() => '?').join(',')})`;
      params.push(...user_ids);
    }

    if (location_ids && location_ids.length > 0) {
      query += ` AND t.location_id IN (${location_ids.map(() => '?').join(',')})`;
      params.push(...location_ids);
    }

    query += ` ORDER BY work_date DESC, employee_name, TIME(JSON_EXTRACT(t.checkin_at, "$[0]"))`;

    console.log('Daily Details Query:', query);
    console.log('Daily Details Params:', params);

    const result = await this.dataSource.query(query, params);
    console.log('Daily Details Result:', result?.length || 0, 'records');
    
    return result;
  }

  /**
   * Lấy chi tiết timesheet hàng ngày kèm notes
   * Xử lý tất cả các lần checkin/checkout trong mảng (không chỉ lần đầu)
   */
  private async getDailyTimesheetDetailsWithNotes(tenantId: number, from: string, to: string, user_ids?: string[], location_ids?: string[]) {
    // Query để lấy tất cả timesheet có BẤT KỲ checkin nào trong khoảng from-to
    // Lấy tất cả timesheet của user/location và filter ở application level để đảm bảo không bỏ sót
    let query = `
      SELECT 
        t.id as timesheet_id,
        t.user_id,
        CONCAT(t.firstname, ' ', t.lastname) as employee_name,
        t.location_name,
        l.business_hours,
        t.checkin_at,
        t.checkout_at,
        t.total_hours,
        t.notes as notes
      FROM timesheet t
      LEFT JOIN locations l ON BINARY l.id = BINARY t.location_id AND l.tenant_id = CAST(t.tenant_id AS CHAR)
      WHERE t.tenant_id = ?
    `;

    const params: any[] = [tenantId];

    if (user_ids && user_ids.length > 0) {
      query += ` AND t.user_id IN (${user_ids.map(() => '?').join(',')})`;
      params.push(...user_ids);
    }

    if (location_ids && location_ids.length > 0) {
      query += ` AND t.location_id IN (${location_ids.map(() => '?').join(',')})`;
      params.push(...location_ids);
    }

    // Lấy tất cả timesheet (không filter theo date ở SQL level)
    // Sẽ filter ở application level để lấy tất cả các lần checkin/checkout
    query += ` ORDER BY t.created_at DESC`;

    const result = await this.dataSource.query(query, params);
    
    // Xử lý để tạo nhiều dòng cho mỗi lần checkin/checkout
    const expandedResult: any[] = [];
    
    result.forEach((row: any) => {
      const checkinAtArray = typeof row.checkin_at === 'string' 
        ? JSON.parse(row.checkin_at) 
        : row.checkin_at || [];
      
      const checkoutAtArray = typeof row.checkout_at === 'string' 
        ? JSON.parse(row.checkout_at) 
        : row.checkout_at || [];
      
      // Tạo một dòng cho mỗi cặp checkin-checkout
      const maxLength = Math.max(checkinAtArray.length, checkoutAtArray.length);
      
      for (let i = 0; i < maxLength; i++) {
        const checkinTime = checkinAtArray[i];
        const checkoutTime = checkoutAtArray[i];
        
        if (!checkinTime) continue; // Bỏ qua nếu không có checkin
        
        const checkinDate = new Date(checkinTime);
        const workDate = checkinDate.toISOString().split('T')[0];
        
        // Chỉ lấy các ngày trong khoảng from-to
        if (workDate < from || workDate > to) {
          continue;
        }
        
        // Tính working hours cho session này
        let sessionHours = 0;
        if (checkoutTime) {
          const checkoutDate = new Date(checkoutTime);
          sessionHours = this.calculateWorkingHours(checkinDate, checkoutDate);
        }
        
        // Xác định note_status
        let noteStatus = '';
        const checkinTimeOnly = checkinTime.split(' ')[1] || '';
        const checkoutTimeOnly = checkoutTime ? (checkoutTime.split(' ')[1] || '') : '';
        
        if (!checkoutTime) {
          noteStatus = 'Quên check-out';
        } else if (checkinTimeOnly > '09:00:00') {
          noteStatus = 'Check-in trễ';
        } else if (checkoutTimeOnly < '17:00:00') {
          noteStatus = 'Check-out sớm';
        } else if (row.notes) {
          noteStatus = 'Chỉnh tay';
        }
        
        expandedResult.push({
          work_date: workDate,
          user_id: row.user_id,
          employee_name: row.employee_name,
          location_name: row.location_name,
          business_hours: row.business_hours,
          checkin_time: checkinTimeOnly,
          checkout_time: checkoutTimeOnly || null,
          working_hours: sessionHours,
          notes: row.notes,
          note_status: noteStatus
        });
      }
    });
    
    // Sort lại theo ngày và tên nhân viên
    expandedResult.sort((a, b) => {
      if (a.work_date !== b.work_date) {
        return b.work_date.localeCompare(a.work_date); // DESC
      }
      if (a.employee_name !== b.employee_name) {
        return a.employee_name.localeCompare(b.employee_name);
      }
      return (a.checkin_time || '').localeCompare(b.checkin_time || '');
    });
    
    return expandedResult;
  }


  /**
   * Tạo sheet duy nhất với chi tiết và tổng hợp
   */
  private createSingleSheetWithSummary(
    dailyDetails: any[], 
    employeeSummary: any[], 
    locationSummary: any[], 
    violations: any[]
  ): XLSX.WorkSheet {
    const excelData: any[] = [];

    // Header cho phần chi tiết
    excelData.push(['TIMESHEET REPORT']);
    excelData.push([]);
    excelData.push([
      'Tên nhân viên',
      'Location',
      'Ngày',
      'Check-in time',
      'Check-out time',
      'Tổng giờ làm',
      'Ghi chú'
    ]);

    // Dữ liệu chi tiết
    dailyDetails.forEach((row, index) => {
      const notes = [];
      if (row.note_status) {
        notes.push(row.note_status);
      }
      if (row.notes) {
        notes.push(row.notes);
      }
      
      const rowIndex = index + 3; // Bắt đầu từ hàng 4 (0-based: 3, Excel: 4)
      const checkinCol = 'D'; // Cột D: Check-in time
      const checkoutCol = 'E'; // Cột E: Check-out time
      const hoursCol = 'F'; // Cột F: Tổng giờ làm
      
      excelData.push([
        row.employee_name || '',
        row.location_name || '',
        row.work_date ? new Date(row.work_date).toLocaleDateString('vi-VN') : '',
        row.checkin_time || '',
        row.checkout_time || '',
        '', // Sẽ thêm công thức sau
        notes.join('; ') || ''
      ]);
    });

    // Khoảng trống
    excelData.push([]);
    excelData.push([]);

    // Phần tổng hợp: Tổng giờ làm của nhân viên
    excelData.push(['TỔNG HỢP: Tổng giờ làm của nhân viên']);
    excelData.push([
      'Tên nhân viên',
      'Location',
      'Tổng giờ làm'
    ]);

    employeeSummary.forEach(row => {
      excelData.push([
        row.employee_name || '',
        row.location_name || '',
        Math.max(0, Math.round((row.total_hours || 0) * 4) / 4)
      ]);
    });

    excelData.push([]);

    // Phần tổng hợp: Tổng giờ của toàn bộ location
    excelData.push(['TỔNG HỢP: Tổng giờ của toàn bộ location']);
    excelData.push([
      'Location',
      'Tổng giờ làm'
    ]);

    locationSummary.forEach(row => {
      excelData.push([
        row.location_name || '',
        Math.max(0, Math.round((row.total_hours || 0) * 4) / 4)
      ]);
    });

    excelData.push([]);

    // Phần tổng hợp: Thống kê nhân viên quên check-out / check-in trễ
    excelData.push(['TỔNG HỢP: Thống kê nhân viên quên check-out / check-in trễ']);
    excelData.push([
      'Tên nhân viên',
      'Location',
      'Quên check-out',
      'Check-in trễ',
      'Check-out sớm',
      'Tổng số vi phạm'
    ]);

    violations.forEach(row => {
      const totalViolations = (row.forgot_checkout_count || 0) + 
                             (row.late_checkin_count || 0) + 
                             (row.early_checkout_count || 0);
      
      excelData.push([
        row.employee_name || '',
        row.location_name || '',
        row.forgot_checkout_count || 0,
        row.late_checkin_count || 0,
        row.early_checkout_count || 0,
        totalViolations
      ]);
    });

    // Tạo worksheet từ data đầy đủ (bao gồm cả phần tổng hợp)
    const worksheet = XLSX.utils.aoa_to_sheet(excelData);
    
    // Đảm bảo các cell time (D và E) được format là text để công thức hoạt động đúng
    // Thêm công thức Excel vào cột "Tổng giờ làm" (cột F) cho phần chi tiết
    dailyDetails.forEach((row, index) => {
      const rowNum = index + 4; // Excel row number (1-based, bắt đầu từ hàng 4)
      const checkinCell = `D${rowNum}`;
      const checkoutCell = `E${rowNum}`;
      const hoursCell = `F${rowNum}`;
      
      // Đảm bảo cell checkin và checkout là text (type 's')
      if (worksheet[checkinCell] && worksheet[checkinCell].v) {
        worksheet[checkinCell].t = 's'; // String type
        worksheet[checkinCell].z = '@'; // Text format
      }
      if (worksheet[checkoutCell] && worksheet[checkoutCell].v) {
        worksheet[checkoutCell].t = 's'; // String type
        worksheet[checkoutCell].z = '@'; // Text format
      }
      
      // Công thức Excel: Tính số giờ làm việc từ checkin và checkout time
      // Xử lý cả text "HH:mm:ss" và time value
      // Format: làm tròn đến 0.25 giờ (15 phút)
      // Thử TIMEVALUE() trước, nếu lỗi thì parse bằng TIME(MID())
      // Sử dụng IFERROR và ISBLANK để xử lý lỗi và empty cell
      const formula = `=IF(OR(ISBLANK(${checkinCell}), ISBLANK(${checkoutCell})), "", IFERROR(ROUND((IFERROR(TIMEVALUE(${checkoutCell}), TIME(MID(${checkoutCell},1,2), MID(${checkoutCell},4,2), MID(${checkoutCell},7,2)))-IFERROR(TIMEVALUE(${checkinCell}), TIME(MID(${checkinCell},1,2), MID(${checkinCell},4,2), MID(${checkinCell},7,2))))*24*4,0)/4, ""))`;
      
      if (!worksheet[hoursCell]) {
        worksheet[hoursCell] = { t: 'n', f: formula };
      } else {
        worksheet[hoursCell].f = formula;
        worksheet[hoursCell].t = 'n'; // Number type
      }
    });
    
    // Merge tiêu đề A1:G1 để nổi bật
    (worksheet as any)['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 6 } }
    ];

    // Thêm AutoFilter cho bảng chi tiết (hàng 3 đến hàng 3 + dailyDetails.length)
    const detailsStartRow = 3; // 1-based (A3)
    const detailsEndRow = detailsStartRow + Math.max(dailyDetails.length, 1); // ít nhất 1 để Excel nhận filter
    (worksheet as any)['!autofilter'] = { ref: `A${detailsStartRow}:G${detailsEndRow}` };
    worksheet['!cols'] = [
      { wch: 25 },  // Tên nhân viên
      { wch: 20 },  // Location
      { wch: 12 },  // Ngày
      { wch: 15 },  // Check-in time
      { wch: 15 },  // Check-out time
      { wch: 15 },  // Tổng giờ làm
      { wch: 30 }   // Ghi chú
    ];

    return worksheet;
  }

  /**
   * Tạo sheet tổng hợp nhân viên
   */
  private createEmployeeSummarySheet(data: any[]): XLSX.WorkSheet {
    const excelData = [
      ['No.', 'Employee Name', 'Email', 'Role', 'Location', 'Business Hours', 'Total Sessions', 'Total Hours', 'Avg Hours/Session', 'Incomplete Sessions'],
      ...data.map((row, index) => {
        const businessHours = this.formatBusinessHours(row.business_hours);
        return [
          index + 1,
          row.employee_name,
          row.email,
          row.role_name,
          row.location_name,
          businessHours,
          row.total_sessions,
          Math.round(row.total_hours * 4) / 4,
          Math.round(row.avg_hours_per_session * 4) / 4,
          row.incomplete_sessions
        ];
      })
    ];

    const worksheet = XLSX.utils.aoa_to_sheet(excelData);
    worksheet['!cols'] = [
      { wch: 5 },   // STT
      { wch: 25 },  // Tên nhân viên
      { wch: 30 },  // Email
      { wch: 15 },  // Vai trò
      { wch: 20 },  // Địa điểm
      { wch: 25 },  // Giờ làm việc
      { wch: 12 },  // Số ca làm
      { wch: 12 },  // Tổng giờ
      { wch: 12 },  // TB giờ/ca
      { wch: 15 }   // Ca chưa hoàn thành
    ];

    return worksheet;
  }

  /**
   * Tạo sheet tổng hợp theo địa điểm
   */
  private createLocationSummarySheet(data: any[]): XLSX.WorkSheet {
    const excelData = [
      ['No.', 'Location ID', 'Location Name', 'Business Hours', 'Total Employees', 'Total Sessions', 'Total Hours', 'Avg Hours/Session'],
      ...data.map((row, index) => {
        const businessHours = this.formatBusinessHours(row.business_hours);
        return [
          index + 1,
          row.location_id,
          row.location_name,
          businessHours,
          row.total_employees,
          row.total_sessions,
          Math.round(row.total_hours * 4) / 4,
          Math.round(row.avg_hours_per_session * 4) / 4
        ];
      })
    ];

    const worksheet = XLSX.utils.aoa_to_sheet(excelData);
    worksheet['!cols'] = [
      { wch: 5 },   // STT
      { wch: 15 },  // Mã địa điểm
      { wch: 25 },  // Tên địa điểm
      { wch: 25 },  // Giờ làm việc
      { wch: 15 },  // Số nhân viên
      { wch: 12 },  // Số ca làm
      { wch: 12 },  // Tổng giờ
      { wch: 12 }   // TB giờ/ca
    ];

    return worksheet;
  }

  /**
   * Tạo sheet thống kê vi phạm
   */
  private createViolationsSheet(data: any[]): XLSX.WorkSheet {
    const excelData = [
      ['No.', 'Employee Name', 'Location', 'Forgot Check-out', 'Late Check-in', 'Early Check-out', 'Total Sessions', 'Violation Rate'],
      ...data.map((row, index) => {
        const totalViolations = row.forgot_checkout_count + row.late_checkin_count + row.early_checkout_count;
        const violationRate = ((totalViolations / row.total_sessions) * 100).toFixed(1);
        return [
          index + 1,
          row.employee_name,
          row.location_name,
          row.forgot_checkout_count,
          row.late_checkin_count,
          row.early_checkout_count,
          row.total_sessions,
          `${violationRate}%`
        ];
      })
    ];

    const worksheet = XLSX.utils.aoa_to_sheet(excelData);
    worksheet['!cols'] = [
      { wch: 5 },   // STT
      { wch: 25 },  // Tên nhân viên
      { wch: 20 },  // Địa điểm
      { wch: 15 },  // Quên check-out
      { wch: 15 },  // Check-in trễ
      { wch: 15 },  // Check-out sớm
      { wch: 10 },  // Tổng ca
      { wch: 15 }   // Tỷ lệ vi phạm
    ];

    return worksheet;
  }

  /**
   * Tạo sheet chi tiết hàng ngày
   */
  private createDailyDetailsSheet(data: any[]): XLSX.WorkSheet {
    const excelData = [
      ['Date', 'Employee Name', 'Location', 'Check-in Time', 'Check-out Time', 'Working Hours', 'Status'],
      ...data.map(row => [
        row.work_date,
        row.employee_name,
        row.location_name,
        row.checkin_time,
        row.checkout_time || 'Not checked out',
        Math.round(row.working_hours * 4) / 4,
        row.status
      ])
    ];

    const worksheet = XLSX.utils.aoa_to_sheet(excelData);
    worksheet['!cols'] = [
      { wch: 12 },  // Ngày
      { wch: 25 },  // Tên nhân viên
      { wch: 20 },  // Địa điểm
      { wch: 12 },  // Giờ vào
      { wch: 12 },  // Giờ ra
      { wch: 12 },  // Số giờ làm
      { wch: 15 }   // Trạng thái
    ];

    return worksheet;
  }

  /**
   * Tạo sheet tổng kết
   */
  private createOverallSummarySheet(employeeData: any[], locationData: any[], violationsData: any[]): XLSX.WorkSheet {
    const totalEmployees = employeeData.length;
    const totalLocations = locationData.length;
    const totalHours = employeeData.reduce((sum, emp) => sum + (emp.total_hours || 0), 0);
    const totalSessions = employeeData.reduce((sum, emp) => sum + (emp.total_sessions || 0), 0);
    const totalViolations = violationsData.reduce((sum, v) => 
      sum + v.forgot_checkout_count + v.late_checkin_count + v.early_checkout_count, 0);

    const excelData = [
      ['TIMESHEET COMPREHENSIVE REPORT'],
      [''],
      ['OVERVIEW STATISTICS'],
      ['Total Employees:', totalEmployees],
      ['Total Locations:', totalLocations],
      ['Total Work Sessions:', totalSessions],
      ['Total Working Hours:', Math.round(totalHours * 4) / 4],
      ['Total Violations:', totalViolations],
      [''],
      ['EMPLOYEE STATISTICS'],
      ['Employee with Highest Hours:', employeeData[0]?.employee_name || 'N/A'],
      ['Highest Hours:', employeeData[0] ? Math.round(employeeData[0].total_hours * 4) / 4 : 0],
      [''],
      ['LOCATION STATISTICS'],
      ['Location with Highest Hours:', locationData[0]?.location_name || 'N/A'],
      ['Highest Hours at Location:', locationData[0] ? Math.round(locationData[0].total_hours * 4) / 4 : 0],
      [''],
      ['VIOLATION STATISTICS'],
      ['Employee with Most Violations:', violationsData[0]?.employee_name || 'N/A'],
      ['Most Violations:', violationsData[0] ? 
        (violationsData[0].forgot_checkout_count + violationsData[0].late_checkin_count + violationsData[0].early_checkout_count) : 0],
      [''],
      ['Report Generated:', new Date().toLocaleString('en-US')]
    ];

    const worksheet = XLSX.utils.aoa_to_sheet(excelData);
    worksheet['!cols'] = [{ wch: 30 }, { wch: 20 }];

    return worksheet;
  }

  /**
   * Format business hours từ JSON thành text dễ đọc
   */
  private formatBusinessHours(businessHours: any): string {
    if (!businessHours) return 'Not configured';
    
    try {
      const hours = typeof businessHours === 'string' ? JSON.parse(businessHours) : businessHours;
      const dayNames = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
      
      // Format 1: {"monday": {"open": "08:00", "close": "18:00", "is_open": true}}
      const lowercaseDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
      
      if (hours[lowercaseDays[0]] && (hours[lowercaseDays[0]].is_open !== undefined)) {
        const formattedDays = lowercaseDays.map((day, index) => {
          if (hours[day] && hours[day].is_open) {
            return `${dayNames[index]}: ${hours[day].open}-${hours[day].close}`;
          }
          return `${dayNames[index]}: Closed`;
        });
        return formattedDays.join('\n');
      }
      
      // Format 2: {"Monday": {"hours": "06:00 AM - 08:00 PM", "status": "on"}}
      const capitalizedDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
      
      if (hours[capitalizedDays[0]] && hours[capitalizedDays[0]].status !== undefined) {
        const formattedDays = capitalizedDays.map((day, index) => {
          if (hours[day] && hours[day].status === 'on') {
            return `${dayNames[index]}: ${hours[day].hours}`;
          }
          return `${dayNames[index]}: Closed`;
        });
        return formattedDays.join('\n');
      }
      
      return 'Unsupported format';
    } catch (error) {
      return 'Format error';
    }
  }

  /**
   * Lấy giờ mở cửa và đóng cửa cho một ngày cụ thể
   */
  private getBusinessHoursForDay(businessHours: any, dayOfWeek: number): { open: string; close: string; isOpen: boolean; status?: string } {
    if (!businessHours) return { open: '09:00', close: '17:00', isOpen: true };
    
    try {
      const hours = typeof businessHours === 'string' ? JSON.parse(businessHours) : businessHours;
      
      // Format 1: {"monday": {"open": "08:00", "close": "18:00", "is_open": true}}
      const lowercaseDays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
      const lowercaseKey = lowercaseDays[dayOfWeek];
      
      if (hours[lowercaseKey] && hours[lowercaseKey].is_open) {
        return {
          open: hours[lowercaseKey].open,
          close: hours[lowercaseKey].close,
          isOpen: true
        };
      }
      
      // Format 2: {"Monday": {"hours": "06:00 AM - 08:00 PM", "status": "on"}}
      const capitalizedDays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const capitalizedKey = capitalizedDays[dayOfWeek];
      
      if (hours[capitalizedKey]) {
        const dayConfig = hours[capitalizedKey];
        
        // Kiểm tra status "off"
        if (dayConfig.status === 'off') {
          return { open: '09:00', close: '17:00', isOpen: false, status: 'off' };
        }
        
        // Nếu status là "on"
        if (dayConfig.status === 'on') {
          const timeRange = dayConfig.hours;
          const [openTime, closeTime] = this.parseTimeRange(timeRange);
          return {
            open: openTime,
            close: closeTime,
            isOpen: true,
            status: 'on'
          };
        }
      }
      
      return { open: '09:00', close: '17:00', isOpen: false };
    } catch (error) {
      return { open: '09:00', close: '17:00', isOpen: true };
    }
  }

  /**
   * Parse time range từ format "06:00 AM - 08:00 PM" thành "06:00" và "20:00"
   */
  private parseTimeRange(timeRange: string): [string, string] {
    try {
      const [openStr, closeStr] = timeRange.split(' - ');
      
      const parseTime = (timeStr: string): string => {
        const [time, period] = timeStr.trim().split(' ');
        const [hours, minutes] = time.split(':');
        let hour24 = parseInt(hours);
        
        if (period === 'PM' && hour24 !== 12) {
          hour24 += 12;
        } else if (period === 'AM' && hour24 === 12) {
          hour24 = 0;
        }
        
        return `${hour24.toString().padStart(2, '0')}:${minutes}`;
      };
      
      return [parseTime(openStr), parseTime(closeStr)];
    } catch (error) {
      return ['09:00', '17:00'];
    }
  }

  /**
   * Validate business hours khi check-in - Chỉ áp dụng cho role Therapist/Artist
   * Block check-in nếu status là "off" (chỉ cho Therapist/Artist)
   */
  async validateBusinessHours(location: any, checkinTime?: Date, role_name?: string): Promise<{ isValid: boolean; message?: string; businessHours?: any; warning?: string }> {
    // Chỉ kiểm tra business_hours cho role Therapist hoặc Artist
    // Hỗ trợ cả "Therapist/Artist", "therapist", "artist" (case-insensitive)
    const normalizedRole = role_name?.toLowerCase() || '';
    const isTherapistOrArtist = normalizedRole.includes('therapist') || normalizedRole.includes('artist');
    
    if (!isTherapistOrArtist) {
      return { isValid: true }; // Các role khác không cần kiểm tra
    }

    if (!location.business_hours) {
      return { isValid: true }; // Không có business_hours thì cho phép check-in
    }

    const now = checkinTime || new Date();
    const dayOfWeek = now.getDay(); // 0 = Sunday, 1 = Monday, ...
    const businessHours = this.getBusinessHoursForDay(location.business_hours, dayOfWeek);

    // Kiểm tra nếu status là "off" - không cho phép check-in (chỉ cho Therapist/Artist)
    if (businessHours.status === 'off') {
      const dayName = this.getDayName(dayOfWeek);
      throw new HttpException(
        {
          success: false,
          message: `${location.name} is not active today (${dayName})`,
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    // Lấy giờ hệ thống
    const systemTimeStr = this.formatSystemTime();
    const currentTime = systemTimeStr.split(' ')[1]; // Lấy phần HH:mm:ss

    // Kiểm tra ngày hoạt động
    if (!businessHours.isOpen) {
      return {
        isValid: true, // Vẫn cho phép check-in
        warning: `${location.name} is not active on ${this.getDayName(dayOfWeek)}. You can still check-in.`,
        businessHours
      };
    }

    // Kiểm tra giờ làm việc - chỉ cảnh báo, không block
    let warning = null;
    
    if (currentTime < businessHours.open) {
      warning = `⚠️ ${location.name} opens at ${businessHours.open}. Current time: ${currentTime}. You can still check-in early.`;
    } else if (currentTime > businessHours.close) {
      warning = `⚠️ ${location.name} closes at ${businessHours.close}. Current time: ${currentTime}. You can still check-in late.`;
    }

    return { 
      isValid: true, // Luôn cho phép check-in
      businessHours,
      warning
    };
  }

  /**
   * Lấy tên ngày trong tuần
   */
  private getDayName(dayOfWeek: number): string {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[dayOfWeek];
  }

  /**
   * Kiểm tra business hours cho một location - Chỉ thông tin, không block
   */
  async checkBusinessHours(tenantId: number, locationId: string): Promise<{
    isOpen: boolean;
    currentTime: string;
    businessHours: any;
    message: string;
    warning?: string;
  }> {
    try {
      // Lấy thông tin location
      const locationResult = await this.dataSource.query(`
        SELECT 
          l.id,
          l.name,
          l.business_hours,
          JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.latitude')) + 0 as location_lat,
          JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.longitude')) + 0 as location_lng
        FROM locations l
        WHERE l.id = ? COLLATE utf8mb4_unicode_ci 
          AND l.tenant_id = ?
        LIMIT 1
      `, [locationId, tenantId]);

      if (!locationResult || locationResult.length === 0) {
        return {
          isOpen: true,
          currentTime: new Date().toTimeString().slice(0, 8),
          businessHours: null,
          message: 'Location not found - assuming open'
        };
      }

      const location = locationResult[0];
      const now = new Date();
      const dayOfWeek = now.getDay();
      const businessHours = this.getBusinessHoursForDay(location.business_hours, dayOfWeek);
      
      // Lấy giờ hệ thống
      const systemTimeStr = this.formatSystemTime();
      const currentTime = systemTimeStr.split(' ')[1]; // Lấy phần HH:mm:ss

      let message = '';
      let warning = null;

      if (!businessHours.isOpen) {
        message = `${location.name} is not active on ${this.getDayName(dayOfWeek)}`;
        warning = 'You can still check-in at any time';
      } else {
        if (currentTime < businessHours.open) {
          message = `${location.name} opens at ${businessHours.open}`;
          warning = `Current time: ${currentTime} - You can check-in early`;
        } else if (currentTime > businessHours.close) {
          message = `${location.name} closes at ${businessHours.close}`;
          warning = `Current time: ${currentTime} - You can check-in late`;
        } else {
          message = `${location.name} is currently in business hours (${businessHours.open} - ${businessHours.close})`;
        }
      }

      return {
        isOpen: businessHours.isOpen,
        currentTime,
        businessHours,
        message,
        warning
      };

    } catch (error) {
      return {
        isOpen: true,
        currentTime: new Date().toTimeString().slice(0, 8),
        businessHours: null,
        message: 'Unable to check business hours - assuming open'
      };
    }
  }

  /**
   * Xử lý vi phạm dựa trên business_hours thực tế
   */
  private processViolationsWithBusinessHours(rawData: any[]): any[] {
    const violationsMap = new Map();

    for (const record of rawData) {
      const key = `${record.user_id}_${record.location_name}`;
      
      if (!violationsMap.has(key)) {
        violationsMap.set(key, {
          user_id: record.user_id,
          employee_name: record.employee_name,
          location_name: record.location_name,
          business_hours: record.business_hours,
          forgot_checkout_count: 0,
          late_checkin_count: 0,
          early_checkout_count: 0,
          total_sessions: 0
        });
      }

      const violation = violationsMap.get(key);
      violation.total_sessions++;

      // Lấy business hours cho ngày làm việc
      const businessHours = this.getBusinessHoursForDay(record.business_hours, record.day_of_week);
      
      // Kiểm tra quên check-out
      if (!record.checkout_time) {
        violation.forgot_checkout_count++;
        continue;
      }

      // Kiểm tra check-in trễ
      const checkinTime = record.checkin_time.split(' ')[1]; // Lấy phần time
      if (checkinTime > businessHours.open) {
        violation.late_checkin_count++;
      }

      // Kiểm tra check-out sớm
      const checkoutTime = record.checkout_time.split(' ')[1]; // Lấy phần time
      if (checkoutTime < businessHours.close) {
        violation.early_checkout_count++;
      }
    }

    // Chỉ trả về những nhân viên có vi phạm
    const violations = Array.from(violationsMap.values()).filter(v => 
      v.forgot_checkout_count > 0 || v.late_checkin_count > 0 || v.early_checkout_count > 0
    );

    // Sắp xếp theo tổng số vi phạm
    return violations.sort((a, b) => {
      const totalA = a.forgot_checkout_count + a.late_checkin_count + a.early_checkout_count;
      const totalB = b.forgot_checkout_count + b.late_checkin_count + b.early_checkout_count;
      return totalB - totalA;
    });
  }

  /**
   * Monthly summary by tenant: list users and their daily times within a month
   */
  async getMonthlyByTenant(tenantId: number, year: number, month: number) {
    if (!tenantId || Number(tenantId) <= 0) {
      throw new Error('X-Tenant-Id is required');
    }

    // Validate month and year
    if (month < 1 || month > 12) {
      throw new Error('Month must be between 1 and 12');
    }
    if (year < 2000 || year > 2100) {
      throw new Error('Year must be between 2000 and 2100');
    }

    // Sử dụng raw query để filter theo ngày trong checkin_at JSON
    const startDate = `${year}-${month.toString().padStart(2, '0')}-01`;
    // Tính ngày cuối cùng của tháng: new Date(year, month, 0) là ngày cuối của tháng trước, nên dùng month (không phải month-1)
    const lastDayOfMonth = new Date(year, month, 0).getDate();
    const endDate = `${year}-${month.toString().padStart(2, '0')}-${lastDayOfMonth.toString().padStart(2, '0')}`;

    const query = `
      SELECT 
        t.id,
        t.user_id,
        t.firstname,
        t.lastname,
        t.role_id,
        t.role_name,
        t.location_name,
        t.checkin_at,
        t.checkout_at,
        t.total_hours,
        t.status,
        t.created_at,
        COALESCE(ep.first_name, a.name, '') as user_first_name,
        COALESCE(ep.last_name, '') as user_last_name,
        COALESCE(ep.email, a.email, '') as user_email,
        jt.idx as checkin_index,
        jt.checkin_time as expanded_checkin_time
      FROM timesheet t
      JOIN JSON_TABLE(
        CASE WHEN JSON_VALID(t.checkin_at) THEN t.checkin_at ELSE JSON_ARRAY() END,
        '$[*]' COLUMNS (
          idx FOR ORDINALITY,
          checkin_time DATETIME PATH '$'
        )
      ) jt
      LEFT JOIN employee_profiles ep ON BINARY ep.id = BINARY t.user_id AND ep.tenant_id = CAST(t.tenant_id AS CHAR)
      LEFT JOIN admins a ON BINARY a.id = BINARY t.user_id AND a.tenant_id = CAST(t.tenant_id AS CHAR)
      WHERE t.tenant_id = ?
        AND DATE(jt.checkin_time) >= ?
        AND DATE(jt.checkin_time) <= ?
      ORDER BY jt.checkin_time ASC
    `;

    const rows = await this.dataSource.query(query, [tenantId, startDate, endDate]);

    // Trả về tất cả các record check-in, không gom theo ngày
    const result: any[] = [];
    
    for (const r of rows) {
      const userId = r.user_id;
      const firstName = r.user_first_name || r.firstname || '';
      const lastName = r.user_last_name || r.lastname || '';
      const fullName = `${firstName} ${lastName}`.trim() || 'Unknown';

      const checkins = r.checkin_at ? (typeof r.checkin_at === 'string' ? JSON.parse(r.checkin_at) : r.checkin_at) : [];
      const checkouts = r.checkout_at ? (typeof r.checkout_at === 'string' ? JSON.parse(r.checkout_at) : r.checkout_at) : [];

      // Phần tử check-in hiện tại theo index từ JSON_TABLE (idx bắt đầu từ 1)
      const idx = Number(r.checkin_index) - 1;
      if (idx < 0 || idx >= checkins.length) continue;

      const thisCheckin = checkins[idx];
      const thisCheckout = (idx < checkouts.length) ? checkouts[idx] : null;

      const checkinDate = new Date(r.expanded_checkin_time || thisCheckin);
      const dateStr = `${checkinDate.getFullYear()}-${(checkinDate.getMonth() + 1).toString().padStart(2, '0')}-${checkinDate.getDate().toString().padStart(2, '0')}`;
      
      // Format thời gian check-in và check-out
      const formatTime = (iso: string | null) => {
        if (!iso) return null;
        const d = new Date(iso);
        return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}:${d.getSeconds().toString().padStart(2, '0')}`;
      };

      // Tính giờ làm việc
      let workingHours = 0;
      if (thisCheckout) {
        const checkinTime = new Date(thisCheckin).getTime();
        const checkoutTime = new Date(thisCheckout).getTime();
        workingHours = (checkoutTime - checkinTime) / (1000 * 60 * 60);
      }

      result.push({
        id: r.id,
        user_id: userId,
        user_name: fullName,
        email: r.user_email || null,
        role_id: r.role_id,
        role_name: r.role_name || 'Unknown',
        location_name: r.location_name,
        date: dateStr,
        checkin_time: formatTime(thisCheckin),
        checkout_time: formatTime(thisCheckout),
        working_hours: Math.round(workingHours * 4) / 4, // Round to 0.25
        status: thisCheckout ? 'COMPLETED' : (r.status || 'ACTIVE'),
        timesheet_id: r.id
      });
    }

    return result;
  }

  /**
   * Validate user belongs to tenant
   * - Role "therapist": check in employee_profiles/admins with matching tenant_id
   * - Other roles: also check in tenant_user table, if user exists in tenant_user with any tenant, allow
   */
  private async validateUserBelongsToTenant(user_id: string, tenant_id: string, role_name?: string): Promise<void> {
    let userExists = false;
    
    // Check if role is therapist (case-insensitive)
    const isTherapist = role_name && role_name.toLowerCase() === 'therapist';
    
    console.log(`🔍 validateUserBelongsToTenant: user_id=${user_id}, tenant_id=${tenant_id}, role_name=${role_name}, isTherapist=${isTherapist}`);
    
    // Check in employee_profiles and admins tables (original logic)
    try {
      const employeeResult = await this.dataSource.query(`
        SELECT id FROM employee_profiles 
        WHERE id = ? AND tenant_id = ?
        LIMIT 1
      `, [user_id, tenant_id]);
      if (employeeResult.length > 0) {
        userExists = true;
        console.log(`✅ User ${user_id} found in employee_profiles with tenant ${tenant_id}`);
      }
    } catch (error) {
      console.warn('Error checking employee_profiles:', error);
    }
    
    if (!userExists) {
      try {
        const adminResult = await this.dataSource.query(`
          SELECT id FROM admins 
          WHERE id = ? AND tenant_id = ?
          LIMIT 1
        `, [user_id, tenant_id]);
        if (adminResult.length > 0) {
          userExists = true;
          console.log(`✅ User ${user_id} found in admins with tenant ${tenant_id}`);
        }
      } catch (error) {
        console.warn('Error checking admins:', error);
      }
    }
    
    // For roles other than "therapist", also check tenant_user table
    // If user exists in tenant_user with any tenant, allow checkin/checkout
    if (!userExists && !isTherapist) {
      try {
        const tenantUserResult = await this.dataSource.query(`
          SELECT user_id, tenant_id FROM tenant_user 
          WHERE user_id = ?
          LIMIT 1
        `, [user_id]);
        if (tenantUserResult.length > 0) {
          userExists = true;
          console.log(`✅ User ${user_id} found in tenant_user table (tenant: ${tenantUserResult[0].tenant_id}), allowing checkin/checkout`);
        } else {
          console.log(`❌ User ${user_id} not found in tenant_user table`);
        }
      } catch (error) {
        // If tenant_user table doesn't exist or error, continue with original validation
        console.warn('Error checking tenant_user table:', error);
      }
    }
    
    if (!userExists) {
      console.log(`❌ User ${user_id} validation failed for tenant ${tenant_id}`);
      throw new HttpException('User does not belong to this tenant', HttpStatus.FORBIDDEN);
    }
  }

  /**
   * Get real coordinates from address using geocoding
   * @param address - Full address string
   * @returns Promise<{latitude: number, longitude: number}>
   */
  async getCoordinatesFromAddress(address: string): Promise<{latitude: number, longitude: number}> {
    try {
      // Method 1: Using Google Geocoding API (requires API key)
      const googleApiKey = process.env.GOOGLE_MAPS_API_KEY;
      if (googleApiKey) {
        console.log('🌐 Trying Google Geocoding API...');
        const response = await axios.get('https://maps.googleapis.com/maps/api/geocode/json', {
          params: {
            address: address,
            key: googleApiKey
          }
        });

        console.log('🌐 Google API response:', response.data.status, response.data.results?.length || 0, 'results');
        if (response.data.status === 'OK' && response.data.results.length > 0) {
          const location = response.data.results[0].geometry.location;
          console.log('✅ Google Geocoding success:', location);
          return {
            latitude: location.lat,
            longitude: location.lng
          };
        }
      }

      // Method 2: Using OpenStreetMap Nominatim (free, no API key required)
      // Try multiple address variants with improved priority for accuracy
      const addressParts = address.split(',').map(p => p.trim()).filter(p => p);
      
      // Build optimized variants - prioritize street + district/city for accuracy
      const addressVariants = [];
      
      // Variant 1: Full address (highest priority for specific locations)
      if (addressParts.length > 0) {
        addressVariants.push(address);
      }
      
      // Variant 2: Street + district + city + country (remove province if duplicate)
      if (addressParts.length >= 3) {
        const street = addressParts[0];
        const district = addressParts[1];
        const cityOrProvince = addressParts[addressParts.length - 2];
        const country = addressParts[addressParts.length - 1];
        const variant = `${street}, ${district}, ${cityOrProvince}, ${country}`;
        if (variant !== address) {
          addressVariants.push(variant);
        }
      }
      
      // Variant 3: Street + city/province + country
      if (addressParts.length >= 2) {
        const street = addressParts[0];
        const cityOrProvince = addressParts[addressParts.length - 2];
        const country = addressParts[addressParts.length - 1];
        addressVariants.push(`${street}, ${cityOrProvince}, ${country}`);
      }
      
      // Variant 4: Street + country (minimal but specific)
      if (addressParts.length >= 2) {
        const street = addressParts[0];
        const country = addressParts[addressParts.length - 1];
        addressVariants.push(`${street}, ${country}`);
      }
      
      // Variant 5: Remove country
      if (addressParts.length > 1) {
        addressVariants.push(addressParts.slice(0, -1).join(', '));
      }

      // Remove duplicates
      const uniqueVariants = [...new Set(addressVariants)].filter(v => v && v.trim());

      for (let i = 0; i < uniqueVariants.length; i++) {
        const addressVariant = uniqueVariants[i];
        try {
          console.log(`🌐 Trying OpenStreetMap Nominatim (${i + 1}/${uniqueVariants.length}):`, addressVariant);
          
          // Add delay between requests to respect Nominatim rate limit (1 req/sec)
          if (i > 0) {
            await new Promise(resolve => setTimeout(resolve, 1100));
          }
          
          const nominatimResponse = await axios.get('https://nominatim.openstreetmap.org/search', {
            params: {
              q: addressVariant,
              format: 'json',
              limit: 5, // Get more results to find better match
              addressdetails: 1,
              'accept-language': 'vi,en' // Prefer Vietnamese addresses
            },
            headers: {
              'User-Agent': 'TimesheetApp/1.0'
            },
            timeout: 5000
          });

          console.log('🌐 Nominatim response:', nominatimResponse.data?.length || 0, 'results');
          if (nominatimResponse.data && nominatimResponse.data.length > 0) {
            // Find best match - prefer results with high importance and good match
            let bestResult = nominatimResponse.data[0];
            
            // If multiple results, prefer ones with better importance score
            if (nominatimResponse.data.length > 1) {
              bestResult = nominatimResponse.data.reduce((best, current) => {
                const bestImportance = parseFloat(best.importance || '0');
                const currentImportance = parseFloat(current.importance || '0');
                return currentImportance > bestImportance ? current : best;
              });
            }
            
            console.log('✅ Nominatim success:', { 
              lat: bestResult.lat, 
              lon: bestResult.lon,
              importance: bestResult.importance,
              display_name: bestResult.display_name?.substring(0, 100)
            });
            
            return {
              latitude: parseFloat(bestResult.lat),
              longitude: parseFloat(bestResult.lon)
            };
          }
        } catch (nominatimError) {
          console.log('🌐 Nominatim variant failed, trying next...');
          continue;
        }
      }

      // Method 3: Using MapBox Geocoding API (requires API key)
      const mapboxToken = process.env.MAPBOX_ACCESS_TOKEN;
      if (mapboxToken) {
        console.log('🌐 Trying Mapbox Geocoding API...');
        const mapboxResponse = await axios.get(`https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(address)}.json`, {
          params: {
            access_token: mapboxToken,
            limit: 1
          }
        });

        console.log('🌐 Mapbox response:', mapboxResponse.data.features?.length || 0, 'features');
        if (mapboxResponse.data.features && mapboxResponse.data.features.length > 0) {
          const coordinates = mapboxResponse.data.features[0].center;
          console.log('✅ Mapbox success:', coordinates);
          return {
            latitude: coordinates[1],
            longitude: coordinates[0]
          };
        }
      }

      console.log('❌ All geocoding methods failed - no API keys or no results');
      throw new HttpException('Unable to get coordinates from address', HttpStatus.BAD_REQUEST);

    } catch (error) {
      console.error('Geocoding error:', error);
      throw new HttpException(
        `Failed to get coordinates from address: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Enhanced GPS accuracy validation with multiple fallback methods
   */
  async getEnhancedGPSCoordinates(latitude: number, longitude: number, userAgent?: string): Promise<{
    latitude: number;
    longitude: number;
    accuracy: number;
    source: string;
    isHighAccuracy: boolean;
  }> {
    // Method 1: Use provided coordinates if they meet accuracy requirements
    if (this.isHighAccuracyGPS(latitude, longitude)) {
      return {
        latitude,
        longitude,
        accuracy: this.calculateGPSAccuracy(latitude, longitude),
        source: 'user_provided',
        isHighAccuracy: true
      };
    }

    // Method 2: Try to get more accurate coordinates from device
    try {
      // This would require browser geolocation API on frontend
      // For now, we'll use the provided coordinates with accuracy warning
      return {
        latitude,
        longitude,
        accuracy: this.calculateGPSAccuracy(latitude, longitude),
        source: 'fallback',
        isHighAccuracy: false
      };
    } catch (error) {
      throw new HttpException(
        'Unable to get accurate GPS coordinates. Please ensure location services are enabled.',
        HttpStatus.BAD_REQUEST
      );
    }
  }

  /**
   * Check if GPS coordinates are high accuracy
   */
  private isHighAccuracyGPS(latitude: number, longitude: number): boolean {
    const latDecimal = latitude.toString().split('.')[1]?.length || 0;
    const lngDecimal = longitude.toString().split('.')[1]?.length || 0;
    
    // High accuracy: at least 5 decimal places (about 1.1m precision)
    return latDecimal >= 5 && lngDecimal >= 5;
  }

  /**
   * Calculate GPS accuracy based on decimal places
   */
  private calculateGPSAccuracy(latitude: number, longitude: number): number {
    const latDecimal = latitude.toString().split('.')[1]?.length || 0;
    const lngDecimal = longitude.toString().split('.')[1]?.length || 0;
    const avgDecimal = (latDecimal + lngDecimal) / 2;
    
    // Accuracy in meters based on decimal places
    // 1 decimal place ≈ 11km, 2 ≈ 1.1km, 3 ≈ 110m, 4 ≈ 11m, 5 ≈ 1.1m, 6 ≈ 0.11m
    return Math.pow(10, 4 - avgDecimal);
  }

  /**
   * Get coordinates from address and validate against location
   * @param address - Full address string
   * @param locationId - Location ID to validate against
   * @param tenantId - Tenant ID
   * @returns Promise<{latitude: number, longitude: number, distance: number}>
   */
  async getCoordinatesAndValidate(address: string, locationId: string, tenantId: number): Promise<{
    latitude: number;
    longitude: number;
    distance: number;
    isWithinRadius: boolean;
  }> {
    // Get coordinates from address
    const coordinates = await this.getCoordinatesFromAddress(address);
    
    // Get location details
    const locationResult = await this.dataSource.query(`
      SELECT 
        l.id,
        l.name,
        JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.latitude')) + 0 as location_lat,
        JSON_UNQUOTE(JSON_EXTRACT(l.address, '$.longitude')) + 0 as location_lng,
        COALESCE(JSON_EXTRACT(l.address, '$.radius_m') + 0, 100) as radius_m
      FROM locations l
      WHERE l.id = ? COLLATE utf8mb4_unicode_ci 
        AND l.tenant_id = ?
      LIMIT 1
    `, [locationId, tenantId]);

    if (!locationResult || locationResult.length === 0) {
      throw new HttpException('Location not found', HttpStatus.NOT_FOUND);
    }

    const location = locationResult[0];
    const locationLat = location.location_lat || 10.762622;
    const locationLng = location.location_lng || 106.660172;
    const radiusM = location.radius_m || 100;

    // Calculate distance
    const distance = this.calculateDistance(
      coordinates.latitude,
      coordinates.longitude,
      locationLat,
      locationLng
    );

    return {
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
      distance: distance,
      isWithinRadius: distance <= radiusM
    };
  }
}
