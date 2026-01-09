/* eslint-disable prettier/prettier */
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import {  Model, Types } from 'mongoose';
import { CreateSaleDto } from './dto/create-sale.dto';
import { DocumentStatus } from 'src/common/enum/document-status.enum';
import { Sale } from './schema/sale.schema';
import { InventoryService } from '../inventory/inventory.service';
import { AppLoggerService } from 'src/common/logger/app-logger.service';

@Injectable()
export class SalesService {
  constructor(
    @InjectModel(Sale.name)
    private readonly saleModel: Model<Sale>,
    private readonly inventoryService: InventoryService,
    private readonly logger: AppLoggerService,
  ) {}

  async createDraft(dto: CreateSaleDto, userId: string) {
  const sale = await this.saleModel.create({
    warehouse_id: new Types.ObjectId(dto.warehouse_id),
    sale_date: new Date(dto.sale_date),
    currency: dto.currency,
    customer_id: dto.customer_id
      ? new Types.ObjectId(dto.customer_id)
      : undefined,
    comment: dto.comment,
    status: DocumentStatus.DRAFT,
    created_by: new Types.ObjectId(userId),
    lines: dto.lines.map(l => ({
      product_id: new Types.ObjectId(l.product_id),
      quantity: l.quantity,
      unit_price: l.unit_price,
      tracking_type: l.tracking_type,
      serial_numbers: l.serial_numbers,
      lot_code: l.lot_code,
      expiration_date: l.expiration_date
        ? new Date(l.expiration_date)
        : undefined,
    })),
  });

  this.logger.info('SALE_DRAFT_CREATED', {
    sale_id: sale._id,
    warehouse_id: sale.warehouse_id,
    created_by: userId,
    lines_count: sale.lines.length,
  });

  return sale;
}


async confirm(saleId: string, userId: string) {
  const sale = await this.saleModel.findById(saleId);

  if (!sale) {
    this.logger.warn('SALE_CONFIRM_BLOCKED', {
      sale_id: saleId,
      reason: 'SALE_NOT_FOUND',
    });

    throw new NotFoundException('Sale not found');
  }

  if (sale.status !== DocumentStatus.DRAFT) {
    this.logger.warn('SALE_CONFIRM_BLOCKED', {
      sale_id: saleId,
      reason: 'STATUS_NOT_DRAFT',
      current_status: sale.status,
    });

    throw new BadRequestException('Only DRAFT can be confirmed');
  }

  for (const line of sale.lines) {
    await this.inventoryService.decreaseStock({
      product_id: line.product_id,
      warehouse_id: sale.warehouse_id,
      tracking_type: line.tracking_type,
      quantity: line.quantity,
      serial_numbers: line.serial_numbers,
      lot_code: line.lot_code,
      expiration_date: line.expiration_date,
    });
  }

  sale.status = DocumentStatus.CONFIRMED;
  sale.confirmed_by = new Types.ObjectId(userId);
  sale.confirmed_at = new Date();

  const saved = await sale.save();

  this.logger.info('SALE_CONFIRMED', {
    sale_id: saved._id,
    warehouse_id: saved.warehouse_id,
    confirmed_by: userId,
    lines_count: saved.lines.length,
  });

  return saved;
}


async cancel(
  saleId: string,
  reason: string,
  userId: string,
) {
  if (!reason) {
    this.logger.warn('SALE_CANCEL_BLOCKED', {
      sale_id: saleId,
      reason: 'REASON_REQUIRED',
    });

    throw new BadRequestException(
      'Cancellation reason is required',
    );
  }

  const sale = await this.saleModel.findById(saleId);

  if (!sale) {
    this.logger.warn('SALE_CANCEL_BLOCKED', {
      sale_id: saleId,
      reason: 'SALE_NOT_FOUND',
    });

    throw new NotFoundException('Sale not found');
  }

  if (sale.status !== DocumentStatus.CONFIRMED) {
    this.logger.warn('SALE_CANCEL_BLOCKED', {
      sale_id: saleId,
      reason: 'STATUS_NOT_CONFIRMED',
      current_status: sale.status,
    });

    throw new BadRequestException(
      'Only CONFIRMED sale can be cancelled',
    );
  }

  for (const line of sale.lines) {
    await this.inventoryService.increaseStock({
      product_id: line.product_id,
      warehouse_id: sale.warehouse_id,
      tracking_type: line.tracking_type,
      quantity: line.quantity,
      serial_numbers: line.serial_numbers,
      lot_code: line.lot_code,
      expiration_date: line.expiration_date,
    });
  }

  sale.status = DocumentStatus.CANCELLED;
  sale.cancelled_by = new Types.ObjectId(userId);
  sale.cancelled_at = new Date();
  sale.cancellation_reason = reason;

  const saved = await sale.save();

  this.logger.info('SALE_CANCELLED', {
    sale_id: saved._id,
    warehouse_id: saved.warehouse_id,
    cancelled_by: userId,
    reason,
    lines_count: saved.lines.length,
  });

  return saved;
}


}
