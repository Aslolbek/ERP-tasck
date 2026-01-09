/* eslint-disable prettier/prettier */
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PurchaseReceipt } from './schemas/purchase-receipt.schema';
import { ProductsService } from '../products/products.service';
import { CreatePurchaseReceiptDto } from './dto/create-purchase-receipt.dto';
import { DocumentStatus } from 'src/common/enum/document-status.enum';
import { ProductTrackingType } from 'src/common/enum/product-tracking-type.enum';
import { InventoryService } from '../inventory/inventory.service';
import { AppLoggerService } from 'src/common/logger/app-logger.service';

@Injectable()
export class PurchaseReceiptsService {
  constructor(
    @InjectModel(PurchaseReceipt.name)
    private readonly receiptModel: Model<PurchaseReceipt>,
    private readonly inventoryService: InventoryService,
    private readonly productsService: ProductsService,
    private readonly logger: AppLoggerService
  ) {}

async createDraft(dto: CreatePurchaseReceiptDto, userId: string) {
  return this.receiptModel.create({
    supplier_id: new Types.ObjectId(dto.supplier_id),
    warehouse_id: new Types.ObjectId(dto.warehouse_id),
    receipt_date: new Date(dto.receipt_date),
    currency: dto.currency,
    invoice_number: dto.invoice_number,
    comment: dto.comment,
    status: DocumentStatus.DRAFT,
    created_by: new Types.ObjectId(userId),

    lines: dto.lines.map(line => ({
      product_id: new Types.ObjectId(line.product_id),
      quantity: line.quantity,
      unit_price: line.unit_price,
      tracking_type: line.tracking_type,
      expiration_date: line.expiration_date
        ? new Date(line.expiration_date)
        : undefined,
      lot_code: line.lot_code,
      serial_numbers: line.serial_numbers,
    })),
  });
}


async confirm(id: string, userId: string) {
  const receipt = await this.receiptModel.findById(id);
  if (!receipt) throw new NotFoundException('Receipt not found');

  if (receipt.status !== DocumentStatus.DRAFT) {
    this.logger.warn('PURCHASE_CONFIRM_BLOCKED', {
      receipt_id: id,
      reason: 'STATUS_NOT_DRAFT',
      current_status: receipt.status,
    });

    throw new BadRequestException(
      'Only DRAFT receipt can be confirmed',
    );
  }

  for (const line of receipt.lines) {
    const product = await this.productsService.findById(
      line.product_id,
    );

    if (
      product.tracking_type === ProductTrackingType.VARIANT &&
      !product.parent_product_id
    ) {
      this.logger.warn('PURCHASE_CONFIRM_BLOCKED', {
        receipt_id: id,
        product_id: line.product_id,
        reason: 'VARIANT_PARENT_FORBIDDEN',
      });

      throw new BadRequestException(
        'Variant parent cannot be purchased',
      );
    }

    if (product.tracking_type !== line.tracking_type) {
      this.logger.warn('PURCHASE_CONFIRM_BLOCKED', {
        receipt_id: id,
        product_id: line.product_id,
        reason: 'TRACKING_TYPE_MISMATCH',
      });

      throw new BadRequestException(
        'Tracking type mismatch',
      );
    }
  }

  for (const line of receipt.lines) {
    await this.inventoryService.increaseStock({
      product_id: line.product_id,
      warehouse_id: receipt.warehouse_id,
      tracking_type: line.tracking_type,
      quantity: line.quantity,
      serial_numbers: line.serial_numbers,
      lot_code: line.lot_code,
      expiration_date: line.expiration_date,
    });

    await this.productsService.markUsed(line.product_id);
  }

  receipt.status = DocumentStatus.CONFIRMED;
  receipt.confirmed_by = new Types.ObjectId(userId);
  receipt.confirmed_at = new Date();

  const saved = await receipt.save();

  this.logger.info('PURCHASE_CONFIRMED', {
    receipt_id: saved._id,
    warehouse_id: saved.warehouse_id,
    lines_count: saved.lines.length,
    confirmed_by: userId,
  });

  return saved;
}


async cancel(id: string, reason: string, userId: string) {
  if (!reason) {
    this.logger.warn('PURCHASE_CANCEL_BLOCKED', {
      receipt_id: id,
      reason: 'REASON_REQUIRED',
    });

    throw new BadRequestException(
      'Cancellation reason is required',
    );
  }

  const receipt = await this.receiptModel.findById(id);

  if (!receipt) {
    this.logger.warn('PURCHASE_CANCEL_BLOCKED', {
      receipt_id: id,
      reason: 'RECEIPT_NOT_FOUND',
    });

    throw new NotFoundException('Receipt not found');
  }

  if (receipt.status !== DocumentStatus.CONFIRMED) {
    this.logger.warn('PURCHASE_CANCEL_BLOCKED', {
      receipt_id: id,
      reason: 'STATUS_NOT_CONFIRMED',
      current_status: receipt.status,
    });

    throw new BadRequestException(
      'Only CONFIRMED receipt can be cancelled',
    );
  }

  for (const line of receipt.lines) {
    await this.inventoryService.decreaseStock({
      product_id: line.product_id,
      warehouse_id: receipt.warehouse_id,
      tracking_type: line.tracking_type,
      quantity: line.quantity,
      serial_numbers: line.serial_numbers,
      lot_code: line.lot_code,
      expiration_date: line.expiration_date,
    });
  }

  receipt.status = DocumentStatus.CANCELLED;
  receipt.cancelled_by = new Types.ObjectId(userId);
  receipt.cancelled_at = new Date();
  receipt.cancellation_reason = reason;

  const saved = await receipt.save();

  this.logger.info('PURCHASE_CANCELLED', {
    receipt_id: saved._id,
    warehouse_id: saved.warehouse_id,
    cancelled_by: userId,
    reason,
    lines_count: saved.lines.length,
  });

  return saved;
}

}
