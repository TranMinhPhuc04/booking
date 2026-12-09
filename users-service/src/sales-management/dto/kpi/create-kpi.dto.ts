// src/sales-management/dto/kpi/create-kpi.dto.ts
import {
  IsUUID,
  IsEnum,
  IsInt,
  Min,
  Max,
  IsNumber,
  ArrayNotEmpty,
  ArrayUnique,
  IsBoolean,
  IsOptional,
} from "class-validator";

export class CreateKpiDto {
  @IsUUID() saleId: string;
  @IsEnum(["month", "quarter"]) timePeriod: "month" | "quarter";
  @IsInt() @Min(1) @Max(12) periodNumber: number;
  @IsInt() @Min(2000) @Max(2100) year: number;
  @IsOptional() @IsNumber() @Min(0) target?: number;
  @ArrayNotEmpty()
  @ArrayUnique()
  locations: { locationId: string; value: number }[];
  @IsOptional() @IsInt() @Min(0) @Max(31) reminderDays?: number;
  @IsBoolean() setAsDefault: boolean;
  @IsOptional()
  @IsEnum(["achieved", "not_achieved", "nearly_achieved"])
  achievement?: "achieved" | "not_achieved" | "nearly_achieved";
}
