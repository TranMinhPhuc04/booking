import {
  Controller,
  Get,
  Headers,
  Query,
  BadRequestException,
  DefaultValuePipe,
} from "@nestjs/common";
import { DashboardKpiService } from "./kpi.service";

function ensureIsoDateOrThrow(label: string, v: string) {
  const d = new Date(v);
  if (!v || Number.isNaN(d.getTime())) {
    throw new BadRequestException(`Invalid "${label}" datetime (use ISO 8601)`);
  }
  return v;
}

@Controller("api/dashboard/overview")
export class DashboardKpiController {
  constructor(private readonly svc: DashboardKpiService) {}

  @Get("booking-stats")
  async getBookingStats(
    @Headers("x-tenant-id") tenantId: string,
    @Query("from", new DefaultValuePipe("")) from: string,
    @Query("to", new DefaultValuePipe("")) to: string,
    @Query("locationId", new DefaultValuePipe("")) locationId: string
  ) {
    if (!tenantId) throw new BadRequestException("Missing X-Tenant-Id header");
    from = ensureIsoDateOrThrow("from", from);
    to = ensureIsoDateOrThrow("to", to);

    // Lấy tất cả treatment status cùng lúc để tối ưu
    const treatmentStatus = await this.svc.getTreatmentStatus(tenantId, from, to, locationId);

    const baseTotal =
      Number(treatmentStatus.awaitingCount || 0) +
      Number(treatmentStatus.doneCount || 0) +
      Number(treatmentStatus.cancelCount || 0);

    const safePercent = (num: number, den: number) =>
      den === 0 ? 0 : Number(((num / den) * 100).toFixed(2));

    const computedDonePercentage = safePercent(
      Number(treatmentStatus.doneCount || 0),
      baseTotal
    );
    const computedAwaitingPercentage = safePercent(
      Number(treatmentStatus.awaitingCount || 0),
      baseTotal
    );
    const computedCancelPercentage = safePercent(
      Number(treatmentStatus.cancelCount || 0),
      baseTotal
    );
    // Note: unidentifiedCount not available in current entity
    const computedUnschedulePercentage = 0;

    return {
      tenantId: tenantId,
      locationId: locationId,
      doneCount: treatmentStatus.doneCount,
      awaitingCount: treatmentStatus.awaitingCount,
      cancelCount: treatmentStatus.cancelCount,
      donePercentage: computedDonePercentage,
      awaitingPercentage: computedAwaitingPercentage,
      cancelPercentage: computedCancelPercentage,
      unschedulePercentage: computedUnschedulePercentage,
      from,
      to,
    };
  }
}
