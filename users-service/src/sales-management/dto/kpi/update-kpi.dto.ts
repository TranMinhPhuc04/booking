// src/sales-management/dto/kpi/update-kpi.dto.ts
import { PartialType, OmitType } from "@nestjs/mapped-types";
import { CreateKpiDto } from "./create-kpi.dto";

export class UpdateKpiDto extends PartialType(
  OmitType(CreateKpiDto, ['locations'] as const)
) {
  locations?: { locationId: string; value: number }[];
}
