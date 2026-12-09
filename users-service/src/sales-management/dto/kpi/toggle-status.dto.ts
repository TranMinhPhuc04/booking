// src/sales-management/dto/kpi/toggle-status.dto.ts
import { IsBoolean } from "class-validator";
export class ToggleStatusDto {
  @IsBoolean() active: boolean;
}
