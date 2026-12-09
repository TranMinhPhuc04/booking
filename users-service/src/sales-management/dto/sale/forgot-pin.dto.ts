// src/sales-management/dto/sale/forgot-pin.dto.ts
import { IsUUID } from "class-validator";
export class ForgotPinDto {
  @IsUUID() saleId: string;
}
