// src/sales-management/dto/sale/toggle-sale-status.dto.ts
import { IsEnum } from "class-validator";

export class ToggleSaleStatusDto {
  @IsEnum(["ACTIVE", "INACTIVE"]) status: "ACTIVE" | "INACTIVE";
}
