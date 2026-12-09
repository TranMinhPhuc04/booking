import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Headers,
  Body,
  HttpStatus,
  Req,
  HttpException,
  Query,
  UseGuards,
} from '@nestjs/common';
import { TimesheetService } from './timesheet.service';
import { CheckinDto, CheckoutDto, UpdateTimesheetDto } from './dto/timesheet.dto';
import { JwtAuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/auth.decorator';

@Controller('api/timesheet')
@UseGuards(JwtAuthGuard)
export class TimesheetController {
  constructor(private readonly timesheetService: TimesheetService) {}

  

  

  


  /**
   * Check-in endpoint - Bắt buộc GPS thực tế
   */
  @Post('checkin')
  async checkin(
    @CurrentUser() user: any,
    @Headers('X-Tenant-Id') tenantId: string, 
    @Headers('User-Agent') userAgent: string,
    @Headers('X-Forwarded-For') forwardedFor: string,
    @Headers('X-Real-IP') realIp: string,
    @Headers('X-GPS-Latitude') gpsLatitude: string,
    @Headers('X-GPS-Longitude') gpsLongitude: string,
    @Headers('X-GPS-Accuracy') gpsAccuracy: string,
    @Req() request: any,
    @Body() body: any
  ) {
    try {
      // Validate user authentication
      if (!user || !user.id) {
        throw new HttpException(
          { success: false, message: 'User authentication required' },
          HttpStatus.UNAUTHORIZED,
        );
      }

      // Use tenant_id from JWT token if not provided in header
      const finalTenantId = (tenantId || user.tenant_id)?.toString().trim();
      if (!finalTenantId) {
        throw new HttpException(
          { success: false, message: 'X-Tenant-Id is required' },
          HttpStatus.BAD_REQUEST,
        );
      }
      // Validate required fields
      const required = ['latitude', 'longitude', 'user_id', 'location_id'];
      const missing = required.filter(field => !body[field]);
      
      if (missing.length > 0) {
        throw new HttpException(
          {
            success: false,
            message: `Missing required fields: ${missing.join(', ')}`,
          },
          HttpStatus.BAD_REQUEST,
        );
      }

      // SECURITY: Validate GPS coordinates are realistic
      let latitude, longitude;
      
      // Priority 1: Use GPS from headers (more secure)
      if (gpsLatitude && gpsLongitude) {
        latitude = parseFloat(gpsLatitude);
        longitude = parseFloat(gpsLongitude);
        console.log(`📍 GPS from headers: ${latitude}, ${longitude}`);
      } 
      // Priority 2: Use GPS from body (fallback)
      else if (body.latitude && body.longitude) {
        latitude = parseFloat(body.latitude);
        longitude = parseFloat(body.longitude);
        console.log(`📍 GPS from body: ${latitude}, ${longitude}`);
      } 
      // No GPS provided
      else {
        throw new HttpException(
          {
            success: false,
            message: 'GPS coordinates required. Please provide X-GPS-Latitude and X-GPS-Longitude headers.',
          },
          HttpStatus.BAD_REQUEST,
        );
      }
      
      // Check if coordinates are valid numbers
      if (isNaN(latitude) || isNaN(longitude)) {
        throw new HttpException(
          {
            success: false,
            message: 'Invalid GPS coordinates. Please enable location services.',
          },
          HttpStatus.BAD_REQUEST,
        );
      }

      // Check if coordinates are not default/zero values
      if (latitude === 0 && longitude === 0) {
        throw new HttpException(
          {
            success: false,
            message: 'Invalid GPS coordinates. Please get your real location.',
          },
          HttpStatus.BAD_REQUEST,
        );
      }

      // Note: GPS validation is now handled inside the checkin service method with role-based distance checking
      // Step 1: Check-in with coordinates
      const checkinDto: CheckinDto = {
        tenant_id: finalTenantId,
        location_id: body.location_id,
        latitude: body.latitude,
        longitude: body.longitude,
        user_id: body.user_id || user.id, // Use authenticated user ID if not provided
        email: body.email || user.email,
        total_hours: body.total_hours,
        device_name: body.device_name,
        user_agent: userAgent,
        source_ip: forwardedFor || realIp || request.connection.remoteAddress
      };
      
      const result = await this.timesheetService.checkin(checkinDto);

      return {
        success: true,
        data: result,
        message: 'Check-in successful',
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: error.message,
        },
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  /**
   * Check-out endpoint - Cùng location, tính thời gian tự động
   */
  @Post('checkout')
  async checkout(
    @CurrentUser() user: any,
    @Headers('X-Tenant-Id') tenantId: string, 
    @Body() body: any
  ) {
    try {
      // Validate user authentication
      if (!user || !user.id) {
        throw new HttpException(
          { success: false, message: 'User authentication required' },
          HttpStatus.UNAUTHORIZED,
        );
      }

      // Use tenant_id from JWT token if not provided in header
      const finalTenantId = (tenantId || user.tenant_id)?.toString().trim();
      if (!finalTenantId) {
        throw new HttpException(
          { success: false, message: 'X-Tenant-Id is required' },
          HttpStatus.BAD_REQUEST,
        );
      }
      // Validate required fields
      const required = ['user_id', 'latitude', 'longitude'];
      const missing = required.filter(field => !body[field]);
      
      if (missing.length > 0) {
      throw new HttpException(
        {
          success: false,
            message: `Missing required fields: ${missing.join(', ')}`,
          },
          HttpStatus.BAD_REQUEST,
        );
      }

      // Kiểm tra nhân viên đã check-in chưa
      const userId = body.user_id || user.id;
      const locationId = body.location_id; // Optional: if provided, ensure checkout from same location
      const currentStatus = await this.timesheetService.getCurrentStatus(finalTenantId, userId, locationId);
      if (!currentStatus.is_checked_in || !currentStatus.current_timesheet) {
      throw new HttpException(
        {
          success: false,
            message: 'Please check-in first. You must check-in before you can check-out.',
            status: 'Not checked in'
        },
        HttpStatus.BAD_REQUEST,
      );
    }

      const checkoutDto: CheckoutDto = {
        tenant_id: finalTenantId,
        timesheet_id: currentStatus.current_timesheet.id, // Lấy từ active timesheet
        location_id: locationId, // Pass location_id if provided
        user_id: userId,
        latitude: body.latitude,
        longitude: body.longitude,
        device_name: body.device_name,
        email: body.email || user.email,
        total_hours: body.total_hours
      };
      
      const result = await this.timesheetService.checkout(checkoutDto);
      
      return {
        success: true,
        data: result,
        message: 'Check-out successful',
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: error.message,
        },
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  @Post('locations/:locationId/auto-geocode')
  async autoGeocodeLocation(
    @CurrentUser() user: any,
    @Headers('X-Tenant-Id') tenantId: string,
    @Param('locationId') locationId: string,
  ) {
    const finalTenantId = (tenantId || user.tenant_id)?.toString().trim();
    if (!finalTenantId) {
      throw new HttpException({ success: false, message: 'X-Tenant-Id is required' }, HttpStatus.BAD_REQUEST);
    }
    try {
      const coords = await this.timesheetService.autoGeocodeLocation(finalTenantId as any, locationId);
      return { success: true, data: coords, message: 'Auto-geocode successful and saved to address' };
    } catch (error) {
      throw new HttpException({ success: false, message: error.message }, HttpStatus.BAD_REQUEST);
    }
  }

  

  /**
   * Unified fetch: Get all timesheets with pagination
   */
  @Get()
  async getAll(
    @CurrentUser() user: any,
    @Headers('X-Tenant-Id') tenantId?: string,
    @Query('page') page?: string,
    @Query('perpage') perpage?: string,
    @Query('employee_name') employeeName?: string,
    @Query('location_name') locationName?: string,
    @Query('user_id') userId?: string,
    @Query('location_id') locationId?: string,
    @Query('year') year?: string,
    @Query('month') month?: string,
    @Query('from') from?: string,
    @Query('to') to?: string
  ) {
    try {
      // Validate user authentication
      if (!user || !user.id) {
        throw new HttpException(
          { success: false, message: 'User authentication required' },
          HttpStatus.UNAUTHORIZED,
        );
      }

      // Use tenant_id from JWT token if not provided in header
      const finalTenantId = (tenantId || user.tenant_id)?.toString().trim();
      if (!finalTenantId) {
        throw new HttpException(
          { success: false, message: 'X-Tenant-Id is required' },
          HttpStatus.BAD_REQUEST,
        );
      }

      // Parse pagination parameters
      const pageNumber = parseInt(page || '1', 10);
      const perPageNumber = parseInt(perpage || '25', 10);
      
      // Validate perpage values (only allow 10, 25, 50, 100)
      const allowedPerPage = [10, 25, 50, 100];
      const finalPerPage = allowedPerPage.includes(perPageNumber) ? perPageNumber : 25;
      
      // Validate page number
      const finalPage = pageNumber > 0 ? pageNumber : 1;

      const result = await this.timesheetService.getCheckinData(
        finalTenantId, 
        finalPage, 
        finalPerPage, 
        employeeName, 
        locationName,
        user.role, // Pass user role
        user.id,   // Pass user ID
        userId,    // Pass user_id filter
        locationId, // Pass location_id filter
        year ? Number(year) : undefined,
        month ? Number(month) : undefined,
        from,
        to
      );
      return {
        success: true,
        data: result.data,
        pagination: {
          page: result.page,
          perpage: result.perPage,
          total: result.total,
          totalPages: result.totalPages
        }
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }


  /**
   * Monthly summary by tenant (list users with daily times per month)
   * GET /api/timesheet/monthly?year=2025&month=10
   * Header: X-Tenant-Id
   */
  @Get('monthly')
  async getMonthlyByTenant(
    @CurrentUser() user: any,
    @Headers('X-Tenant-Id') tenantId: number,
    @Query('year') year?: string,
    @Query('month') month?: string,
  ) {
    try {
      // Validate user authentication
      if (!user || !user.id) {
        throw new HttpException(
          { success: false, message: 'User authentication required' },
          HttpStatus.UNAUTHORIZED,
        );
      }

      // Use tenant_id from JWT token if not provided in header
      const finalTenantId = tenantId || user.tenant_id;
      if (!finalTenantId || Number(finalTenantId) <= 0) {
        throw new HttpException(
          { success: false, message: 'X-Tenant-Id is required' },
          HttpStatus.BAD_REQUEST,
        );
      }

      const y = Number(year) || new Date().getFullYear();
      const m = Number(month) || new Date().getMonth() + 1;
      const result = await this.timesheetService.getMonthlyByTenant(finalTenantId, y, m);
      return { success: true, data: result };
    } catch (error) {
      throw new HttpException(
        { success: false, message: error.message },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Kiểm tra business hours của location
   */
  @Get('business-hours/:locationId')
  async checkBusinessHours(
    @CurrentUser() user: any,
    @Headers('X-Tenant-Id') tenantId: number,
    @Param('locationId') locationId: string
  ) {
    try {
      // Validate user authentication
      if (!user || !user.id) {
        throw new HttpException(
          { success: false, message: 'User authentication required' },
          HttpStatus.UNAUTHORIZED,
        );
      }

      // Use tenant_id from JWT token if not provided in header
      const finalTenantId = tenantId || user.tenant_id;
      if (!finalTenantId || Number(finalTenantId) <= 0) {
        throw new HttpException(
          { success: false, message: 'X-Tenant-Id is required' },
          HttpStatus.BAD_REQUEST,
        );
      }

      const result = await this.timesheetService.checkBusinessHours(finalTenantId, locationId);
      
      return {
        success: true,
        data: result,
        message: result.message,
        warning: result.warning
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: error.message,
        },
        HttpStatus.BAD_REQUEST,
      );
    }
  }



  /**
   * Kiểm tra trạng thái check-in/out hiện tại
   */
  @Get('status')
  async getCurrentStatus(
    @CurrentUser() user: any,
    @Headers('X-Tenant-Id') tenantId: number,
    @Query('user_id') userId: string
  ) {
    try {
      // Validate user authentication
      if (!user || !user.id) {
        throw new HttpException(
          { success: false, message: 'User authentication required' },
          HttpStatus.UNAUTHORIZED,
        );
      }

      // Use tenant_id from JWT token if not provided in header
      const finalTenantId = (tenantId || user.tenant_id)?.toString().trim();
      if (!finalTenantId) {
        throw new HttpException({ success: false, message: 'X-Tenant-Id is required' }, HttpStatus.BAD_REQUEST);
      }
      
      // Use authenticated user ID if not provided in query
      const finalUserId = userId || user.id;
      if (!finalUserId) {
        throw new HttpException({ success: false, message: 'user_id is required' }, HttpStatus.BAD_REQUEST);
      }
      
      const result = await this.timesheetService.getCurrentStatus(finalTenantId, finalUserId);
      return {
        success: true,
        data: result,
        message: result.message,
        next_action: result.next_action
      };
    } catch (error) {
      throw new HttpException({ success: false, message: error.message }, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Update timesheet trực tiếp (Admin)
   */
  @Put(':id')
  async updateTimesheet(
    @CurrentUser() user: any,
    @Headers('X-Tenant-Id') adminId: number, 
    @Param('id') id: string, 
    @Body() updateDto: UpdateTimesheetDto
  ) {
    try {
      // Validate user authentication
      if (!user || !user.id) {
        throw new HttpException(
          { success: false, message: 'User authentication required' },
          HttpStatus.UNAUTHORIZED,
        );
      }

      // Use tenant_id from JWT token if not provided in header
      const finalTenantId = adminId || user.tenant_id;
      if (!finalTenantId || Number(finalTenantId) <= 0) {
        throw new HttpException({ success: false, message: 'X-Tenant-Id is required' }, HttpStatus.BAD_REQUEST);
      }
      const result = await this.timesheetService.updateTimesheet(id, updateDto, user.id, Number(finalTenantId));
      return { success: true, data: result, message: 'Updated successfully' };
    } catch (error) {
      throw new HttpException({ success: false, message: error.message }, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Delete timesheet (Admin) - Support both full delete and day delete
   */
  @Delete(':id')
  async deleteTimesheet(
    @CurrentUser() user: any,
    @Headers('X-Tenant-Id') adminId: number, 
    @Param('id') id: string,
    @Query('date') date?: string
  ) {
    try {
      // Validate user authentication
      if (!user || !user.id) {
        throw new HttpException(
          { success: false, message: 'User authentication required' },
          HttpStatus.UNAUTHORIZED,
        );
      }

      // If date parameter is provided, delete specific day
      if (date) {
        const result = await this.timesheetService.deleteTimesheetDay(id, date);
        return { success: true, data: result, message: 'Day deleted successfully' };
      }

      // Otherwise, delete entire timesheet
      const finalTenantId = adminId || user.tenant_id;
      if (!finalTenantId || Number(finalTenantId) <= 0) {
        throw new HttpException({ success: false, message: 'X-Tenant-Id is required' }, HttpStatus.BAD_REQUEST);
      }
      const result = await this.timesheetService.deleteTimesheet(id, user.id, Number(finalTenantId));
      return { success: true, data: result, message: 'Timesheet deleted successfully' };
    } catch (error) {
      throw new HttpException({ success: false, message: error.message }, HttpStatus.BAD_REQUEST);
    }
  }



  /**
   * Export Excel tổng hợp timesheet - Upload lên VNG Cloud và trả về URL
   */
  @Post('export/excel')
  async exportExcel(
    @CurrentUser() user: any,
    @Headers('X-Tenant-Id') tenantId: number,
    @Body() exportDto: any,
    @Query('from') fromDate?: string,
    @Query('to') toDate?: string,
    @Query('year') year?: string,
    @Query('month') month?: string
  ) {
    try {
      // Validate user authentication
      if (!user || !user.id) {
        throw new HttpException(
          { success: false, message: 'User authentication required' },
          HttpStatus.UNAUTHORIZED,
        );
      }

      // Use tenant_id from JWT token if not provided in header
      const finalTenantId = tenantId || user.tenant_id;
      if (!finalTenantId || Number(finalTenantId) <= 0) {
        throw new HttpException({ success: false, message: 'X-Tenant-Id is required' }, HttpStatus.BAD_REQUEST);
      }

      // Merge query parameters với logic: từ from đến hết tháng year/month (nếu có)
      // Ưu tiên: query params > body params
      const fromQuery = fromDate;
      const toQuery = toDate;
      // Chỉ coi là có giá trị nếu không phải undefined, null, hoặc chuỗi rỗng
      const fromBody = (exportDto?.from && typeof exportDto.from === 'string' && exportDto.from.trim() !== '') ? exportDto.from : undefined;
      const toBody = (exportDto?.to && typeof exportDto.to === 'string' && exportDto.to.trim() !== '') ? exportDto.to : undefined;
      
      // Nếu có year/month, tính ngày cuối tháng
      // Nếu chỉ có month mà không có year, sử dụng năm hiện tại
      let yearMonthEndDate: string | null = null;
      let yearMonthStartDate: string | null = null;
      if (month) {
        const y = year ? Number(year) : new Date().getFullYear();
        const m = Number(month);
        if (!m || m < 1 || m > 12) {
          throw new HttpException({ success: false, message: 'Invalid month (must be 1-12)' }, HttpStatus.BAD_REQUEST);
        }
        if (y && (y < 1900 || y > 2100)) {
          throw new HttpException({ success: false, message: 'Invalid year' }, HttpStatus.BAD_REQUEST);
        }
        const lastDay = new Date(y, m, 0).getDate();
        yearMonthStartDate = `${y}-${m.toString().padStart(2, '0')}-01`;
        yearMonthEndDate = `${y}-${m.toString().padStart(2, '0')}-${lastDay.toString().padStart(2, '0')}`;
      }

      // Logic merge:
      // 1. Nếu có from/to trong query params: ưu tiên từ query, merge với year/month nếu có
      // 2. Nếu chỉ có year/month (không có from/to trong query): export tháng đó
      // 3. Nếu có from/to trong body và year/month: merge từ from đến hết tháng year/month
      // 4. Nếu chỉ có from/to: dùng from/to
      // 5. Nếu không có gì: mặc định toàn bộ
      
      let finalFrom: string | undefined;
      let finalTo: string | undefined;

      if (fromQuery || toQuery) {
        // Có from/to trong query params - ưu tiên query params
        finalFrom = fromQuery || fromBody;
        finalTo = toQuery || toBody;
        
        // Nếu có year/month, merge với year/month
        if (yearMonthEndDate) {
          if (!finalFrom) {
            // Nếu không có from, lấy từ đầu tháng year/month
            finalFrom = yearMonthStartDate;
          }
          if (!finalTo) {
            // Không có to, lấy hết tháng year/month
            finalTo = yearMonthEndDate;
          } else {
            // So sánh to với hết tháng year/month, lấy ngày lớn hơn
            const toDateObj = new Date(finalTo);
            const yearMonthEndDateObj = new Date(yearMonthEndDate);
            if (yearMonthEndDateObj > toDateObj) {
              finalTo = yearMonthEndDate;
            }
          }
        }
      } else if (yearMonthEndDate && !fromBody && !toBody) {
        // Chỉ có year/month, KHÔNG có from/to trong body hoặc query
        finalFrom = yearMonthStartDate;
        finalTo = yearMonthEndDate;
      } else if (yearMonthEndDate && (fromBody || toBody)) {
        // Có year/month và có from/to trong body (không có trong query)
        // Merge: từ from (hoặc đầu tháng) đến max(to, hết tháng)
        if (fromBody) {
          finalFrom = fromBody;
        } else {
          finalFrom = yearMonthStartDate;
        }
        
        if (toBody) {
          // So sánh to với hết tháng year/month, lấy ngày lớn hơn
          const toDateObj = new Date(toBody);
          const yearMonthEndDateObj = new Date(yearMonthEndDate);
          if (yearMonthEndDateObj > toDateObj) {
            finalTo = yearMonthEndDate;
          } else {
            finalTo = toBody;
          }
        } else {
          finalTo = yearMonthEndDate;
        }
      } else if (fromBody || toBody) {
        // Chỉ có from/to trong body, không có year/month
        finalFrom = fromBody;
        finalTo = toBody;
      }

      const finalExportDto = {
        ...exportDto,
        from: finalFrom,
        to: finalTo,
        year: year ? Number(year) : undefined,
        month: month ? Number(month) : undefined,
      };

      // Nếu vẫn thiếu from/to => mặc định xuất toàn bộ (từ rất sớm đến hôm nay)
      // NHƯNG nếu đã có month thì dùng giá trị từ yearMonthStartDate/yearMonthEndDate
      if (!finalExportDto.from || !finalExportDto.to) {
        if (month && yearMonthStartDate && yearMonthEndDate) {
          // Nếu có month, dùng giá trị từ yearMonthStartDate/yearMonthEndDate
          finalExportDto.from = yearMonthStartDate;
          finalExportDto.to = yearMonthEndDate;
        } else if (!month) {
          // Nếu không có month, mặc định xuất toàn bộ
          const today = new Date();
          const todayStr = `${today.getFullYear()}-${(today.getMonth()+1).toString().padStart(2, '0')}-${today.getDate().toString().padStart(2, '0')}`;
          finalExportDto.from = '1970-01-01';
          finalExportDto.to = todayStr;
        }
      }

      // Debug log để kiểm tra
      console.log('Export Excel - Debug Info:', {
        monthQuery: month,
        yearQuery: year,
        fromQuery: fromQuery,
        toQuery: toQuery,
        fromBody: fromBody,
        toBody: toBody,
        yearMonthStartDate: yearMonthStartDate,
        yearMonthEndDate: yearMonthEndDate,
        finalFrom: finalExportDto.from,
        finalTo: finalExportDto.to,
        month: finalExportDto.month,
        year: finalExportDto.year
      });

      // Export và upload lên VNG Cloud, trả về URL
      const url = await this.timesheetService.exportComprehensiveExcel(finalTenantId, finalExportDto);
      
      return {
        success: true,
        data: {
          message: 'Export thành công',
          url: url,
        },
      };
    } catch (error) {
      throw new HttpException({ success: false, message: error.message }, HttpStatus.BAD_REQUEST);
    }
  }



}
