import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { KpisdbBookingStatusEntity } from "src/kpi-dashboard/enities/kpisdb_booking_status";
import { Between, Repository } from "typeorm";
import { BookingsService } from "../bookings/bookings.service";

@Injectable()
export class DashboardKpiService {
  constructor(
    @InjectRepository(KpisdbBookingStatusEntity, "komo_booking_product")
    private readonly bookingstatusRepo: Repository<KpisdbBookingStatusEntity>,
    private readonly bookingsService: BookingsService
  ) {}

  // Lấy tất cả treatment status cùng lúc để tối ưu
  async getTreatmentStatus(
    tenantId: string,
    from: string,
    to: string,
    locationId?: string
  ) {
    const result = await this.bookingsService.getTreatmentStatus(
      tenantId,
      locationId,
      undefined, // saleId
      from,
      to
    );
    
    return {
      doneCount: result.doneCount,
      awaitingCount: result.awaitingCount,
      cancelCount: result.cancelCount,
      unscheduledCount: result.unscheduledCount,
      total: result.total,
      from,
      to,
    };
  }

  async doneCount(
    tenantId: string,
    from: string,
    to: string,
    locationId?: string
  ) {
    // Gọi BookingsService để nhất quán với các APIs khác
    const result = await this.bookingsService.getTreatmentStatus(
      tenantId,
      locationId,
      undefined, // saleId
      from,
      to
    );
    
    return {
      doneCount: result.doneCount,
      from,
      to,
    };
  }

  async donePercentage(
    tenantId: string,
    from: string,
    to: string,
    locationId?: string
  ) {
    const where: any = { tenantId: tenantId, scheduleDay: Between(from, to) };
    if (locationId) where.locationId = locationId;
    const kpi = await this.bookingstatusRepo.find({ where });
    const total = kpi.reduce(
      (acc, item) =>
        acc +
        Number(item.doneCount || 0) +
        Number(item.awaitingCount || 0) +
        Number(item.cancelCount || 0),
      0
    );
    const done = kpi.reduce(
      (acc, item) => acc + Number(item.doneCount || 0),
      0
    );
    return {
      donePercentage:
        total === 0 ? 0 : Number(((done / total) * 100).toFixed(2)),
      from,
      to,
    };
  }

  async awaitingCount(
    tenantId: string,
    from: string,
    to: string,
    locationId?: string
  ) {
    // Gọi BookingsService để nhất quán với các APIs khác
    const result = await this.bookingsService.getTreatmentStatus(
      tenantId,
      locationId,
      undefined, // saleId
      from,
      to
    );
    
    return {
      awaitingCount: result.awaitingCount,
      from,
      to,
    };
  }

  async awaitingPercentage(
    tenantId: string,
    from: string,
    to: string,
    locationId?: string
  ) {
    const where: any = { tenantId: tenantId, scheduleDay: Between(from, to) };
    if (locationId) where.locationId = locationId;
    const kpi = await this.bookingstatusRepo.find({ where });
    const total = kpi.reduce(
      (acc, item) =>
        acc +
        Number(item.doneCount || 0) +
        Number(item.awaitingCount || 0) +
        Number(item.cancelCount || 0),
      0
    );
    const awaiting = kpi.reduce(
      (acc, item) => acc + Number(item.awaitingCount || 0),
      0
    );
    return {
      awaitingPercentage:
        total === 0 ? 0 : Number(((awaiting / total) * 100).toFixed(2)),
      from,
      to,
    };
  }

  async cancelCount(
    tenantId: string,
    from: string,
    to: string,
    locationId?: string
  ) {
    // Gọi BookingsService để nhất quán với các APIs khác
    const result = await this.bookingsService.getTreatmentStatus(
      tenantId,
      locationId,
      undefined, // saleId
      from,
      to
    );
    
    return {
      cancelCount: result.cancelCount,
      from,
      to,
    };
  }

  async cancelPercentage(
    tenantId: string,
    from: string,
    to: string,
    locationId?: string
  ) {
    const where: any = { tenantId: tenantId, scheduleDay: Between(from, to) };
    if (locationId) where.locationId = locationId;
    const kpi = await this.bookingstatusRepo.find({ where });
    const total = kpi.reduce(
      (acc, item) =>
        acc +
        Number(item.doneCount || 0) +
        Number(item.awaitingCount || 0) +
        Number(item.cancelCount || 0),
      0
    );
    const cancel = kpi.reduce(
      (acc, item) => acc + Number(item.cancelCount || 0),
      0
    );
    return {
      cancelPercentage:
        total === 0 ? 0 : Number(((cancel / total) * 100).toFixed(2)),
      from,
      to,
    };
  }

  async refundPercentage(
    tenantId: string,
    from: string,
    to: string,
    locationId?: string
  ) {
    const where: any = { tenantId: tenantId, scheduleDay: Between(from, to) };
    if (locationId) where.locationId = locationId;
    const kpi = await this.bookingstatusRepo.find({ where });
    const total = kpi.reduce(
      (acc, item) =>
        acc +
        Number(item.doneCount || 0) +
        Number(item.awaitingCount || 0) +
        Number(item.cancelCount || 0),
      0
    );
    // Note: refundCount field not available in current entity
    return {
      refundPercentage: 0,
      from,
      to,
    };
  }

  async refundCount(
    tenantId: string,
    from: string,
    to: string,
    locationId?: string
  ) {
    const where: any = { tenantId: tenantId, scheduleDay: Between(from, to) };
    if (locationId) where.locationId = locationId;
    const kpi = await this.bookingstatusRepo.find({ where });
    return {
      refundCount: 0, // refundCount field not available in current entity
      from,
      to,
    };
  }

  async unidentifiedCount(
    tenantId: string,
    from: string,
    to: string,
    locationId?: string
  ) {
    const where: any = { tenantId: tenantId, scheduleDay: Between(from, to) };
    if (locationId) where.locationId = locationId;
    const kpi = await this.bookingstatusRepo.find({ where });
    return {
      unidentifiedCount: kpi.reduce(
        (acc, item) => 0, // undentifiedCount field not available in current entity
        0
      ),
      from,
      to,
    };
  }

  async unidentifiedPercentage(
    tenantId: string,
    from: string,
    to: string,
    locationId?: string
  ) {
    const where: any = { tenantId: tenantId, scheduleDay: Between(from, to) };
    if (locationId) where.locationId = locationId;
    const kpi = await this.bookingstatusRepo.find({ where });
    const total = kpi.reduce(
      (acc, item) =>
        acc +
        Number(item.doneCount || 0) +
        Number(item.awaitingCount || 0) +
        Number(item.cancelCount || 0),
      0
    );
    const unidentified = kpi.reduce(
      (acc, item) => 0, // undentifiedCount field not available in current entity
      0
    );
    return {
      unidentifiedPercentage:
        total === 0 ? 0 : Number(((unidentified / total) * 100).toFixed(2)),
      from,
      to,
    };
  }

  async partialPaidPercentage(
    tenantId: string,
    from: string,
    to: string,
    locationId?: string
  ) {
    const where: any = { tenantId: tenantId, scheduleDay: Between(from, to) };
    if (locationId) where.locationId = locationId;
    const kpi = await this.bookingstatusRepo.find({ where });
    const total = kpi.reduce(
      (acc, item) =>
        acc +
        Number(item.doneCount || 0) +
        Number(item.awaitingCount || 0) +
        Number(item.cancelCount || 0),
      0
    );
    const partialPaid = kpi.reduce(
      (acc, item) => 0, // partialPaidCount field not available in current entity
      0
    );
    return {
      partialPaidPercentage:
        total === 0 ? 0 : Number(((partialPaid / total) * 100).toFixed(2)),
      from,
      to,
    };
  }

  async partialPaidCount(
    tenantId: string,
    from: string,
    to: string,
    locationId?: string
  ) {
    const where: any = { tenantId: tenantId, scheduleDay: Between(from, to) };
    if (locationId) where.locationId = locationId;
    const kpi = await this.bookingstatusRepo.find({ where });
    return {
      partialPaidCount: kpi.reduce(
        (acc, item) => 0, // partialPaidCount field not available in current entity
        0
      ),
      from,
      to,
    };
  }

  async expiredPercentage(
    tenantId: string,
    from: string,
    to: string,
    locationId?: string
  ) {
    const where: any = { tenantId: tenantId, scheduleDay: Between(from, to) };
    if (locationId) where.locationId = locationId;
    const kpi = await this.bookingstatusRepo.find({ where });
    const total = kpi.reduce(
      (acc, item) =>
        acc +
        Number(item.doneCount || 0) +
        Number(item.awaitingCount || 0) +
        Number(item.cancelCount || 0),
      0
    );
    const expired = kpi.reduce(
      (acc, item) => 0, // expiredCount field not available in current entity
      0
    );
    return {
      expiredPercentage:
        total === 0 ? 0 : Number(((expired / total) * 100).toFixed(2)),
      from,
      to,
    };
  }

  async expiredCount(
    tenantId: string,
    from: string,
    to: string,
    locationId?: string
  ) {
    const where: any = { tenantId: Number(tenantId), day: Between(from, to) };
    if (locationId) where.locationId = locationId;
    const kpi = await this.bookingstatusRepo.find({ where });
    return {
      expiredCount: kpi.reduce(
        (acc, item) => 0, // expiredCount field not available in current entity
        0
      ),
      from,
      to,
    };
  }

  async approvedPercentage(
    tenantId: string,
    from: string,
    to: string,
    locationId?: string
  ) {
    const where: any = { tenantId: Number(tenantId), day: Between(from, to) };
    if (locationId) where.locationId = locationId;
    const kpi = await this.bookingstatusRepo.find({ where });
    const total = kpi.reduce(
      (acc, item) =>
        acc +
        Number(item.doneCount || 0) +
        Number(item.awaitingCount || 0) +
        Number(item.cancelCount || 0),
      0
    );
    const approved = kpi.reduce(
      (acc, item) => 0, // approvedCount field not available in current entity
      0
    );
    return {
      approvedPercentage:
        total === 0 ? 0 : Number(((approved / total) * 100).toFixed(2)),
      from,
      to,
    };
  }

  async approvedCount(
    tenantId: string,
    from: string,
    to: string,
    locationId?: string
  ) {
    const kpi = await this.bookingstatusRepo.find({
      where: (() => {
        const where: any = {
          tenantId: tenantId,
          scheduleDay: Between(from, to),
        };
        if (locationId) where.locationId = locationId;
        return where;
      })(),
    });

    return {
      approvedCount: kpi.reduce(
        (acc, item) => 0, // approvedCount field not available in current entity
        0
      ),
      from,
      to,
    };
  }
}
