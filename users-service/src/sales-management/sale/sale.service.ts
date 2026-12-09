// src/sales-management/sale/sale.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { EmployeeProfile } from "../entities/employee-profile.entity";
import { CreateSaleDto } from "../dto/sale/create-sale.dto";
import { ForgotPinDto } from "../dto/sale/forgot-pin.dto";
import { randomUUID } from "crypto";
import { Role2 } from "../entities/role2.entity";
import { ToggleSaleStatusDto } from "../dto/sale/toggle-sale-status.dto";

@Injectable()
export class SaleService {
  constructor(
    @InjectRepository(EmployeeProfile)
    private readonly repo: Repository<EmployeeProfile>,
    @InjectRepository(Role2)
    private readonly roleRepo: Repository<Role2>
  ) {}

  async invite(tenantId: string, dto: CreateSaleDto): Promise<EmployeeProfile> {
    const role = await this.roleRepo.findOneBy({ code: dto.role });

    if (!role) {
      throw new NotFoundException(`Role with code "${dto.role}" not found`);
    }

    const sale = this.repo.create({
      id: randomUUID(),
      tenantId: tenantId,
      firstName: dto.firstName,
      lastName: dto.lastName,
      email: dto.email,
      newRoleId: role.id,
    });

    // Lưu vào database
    const savedSale = await this.repo.save(sale);

    // Trả về kết quả với thông tin role
    return this.repo.findOne({
      where: { id: savedSale.id },
      relations: ["newRole"],
    });
  }

  async forgotPin(dto: ForgotPinDto): Promise<string> {
    const sale = await this.repo.findOneBy({ id: dto.saleId });
    if (!sale) throw new NotFoundException("Sale not found");
    const newPin = Math.floor(100000 + Math.random() * 900000).toString();
    // Giả sử lưu vào pinCode column
    (sale as any).pinCode = newPin;
    await this.repo.save(sale);
    return newPin;
  }

  async findAllByStatus(
    tenantId: string,
    status: "ACTIVE" | "INACTIVE"
  ): Promise<[EmployeeProfile[], number]> {
    return this.repo.findAndCount({
      where: { tenantId, status },
    });
  }

  async changeStatus(
    tenantId: string,
    saleId: string,
    dto: ToggleSaleStatusDto
  ): Promise<EmployeeProfile> {
    if (!tenantId) {
      throw new BadRequestException("Missing X-Tenant-Id header");
    }

    const sale = await this.repo.findOne({ where: { id: saleId, tenantId } });
    if (!sale) {
      throw new NotFoundException("Sale not found");
    }

    sale.status = dto.status;
    await this.repo.save(sale);
    return sale;
  }
}
