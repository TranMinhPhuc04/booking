// src/sales-management/sale/sale.controller.ts
import {
  Controller,
  Post,
  Body,
  Param,
  Get,
  Headers,
  Patch,
} from "@nestjs/common";
import { SaleService } from "./sale.service";
import { CreateSaleDto } from "../dto/sale/create-sale.dto";
import { ForgotPinDto } from "../dto/sale/forgot-pin.dto";
import { ToggleSaleStatusDto } from "../dto/sale/toggle-sale-status.dto";

@Controller("api/sales")
export class SaleController {
  constructor(private readonly svc: SaleService) {}

  @Post("invite")
  invite(@Headers("X-Tenant-Id") tenantId: string, @Body() dto: CreateSaleDto) {
    return this.svc.invite(tenantId, dto);
  }

  @Post("forgot-pin")
  forgotPin(@Body() dto: ForgotPinDto) {
    return this.svc.forgotPin(dto);
  }

  @Get(":status")
  async inactive(
    @Headers("X-Tenant-Id") tenantId: string,
    @Param("status") status: "ACTIVE" | "INACTIVE"
  ) {
    return this.svc.findAllByStatus(tenantId, status);
  }

  @Patch(":saleId/status")
  async changeStatus(
    @Headers("X-Tenant-Id") tenantId: string,
    @Param("saleId") saleId: string,
    @Body() dto: ToggleSaleStatusDto
  ) {
    return this.svc.changeStatus(tenantId, saleId, dto);
  }
}
