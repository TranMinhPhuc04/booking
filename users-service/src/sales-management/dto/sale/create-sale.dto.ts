// src/sales-management/dto/sale/create-sale.dto.ts
import { IsEmail, IsEnum, IsOptional, IsString } from "class-validator";

export class CreateSaleDto {
  @IsString() tenantId: string;
  @IsString() firstName: string;
  @IsOptional() @IsString() lastName?: string;
  @IsEmail() email: string;
  @IsEnum(["sale_leader", "sale"]) role: "sale_leader" | "sale";
}
