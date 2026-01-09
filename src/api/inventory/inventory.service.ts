/* eslint-disable prettier/prettier */
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Inventory } from './schemas/inventory.schema';
import { ProductTrackingType } from 'src/common/enum/product-tracking-type.enum';
import { StockMutationInput } from 'src/common/types/inventory.types';

@Injectable()
export class InventoryService {
  constructor(
    @InjectModel(Inventory.name)
    private readonly inventoryModel: Model<Inventory>,
  ) {}


  async increaseStock(input: StockMutationInput) {
    const inventory = await this.getOrCreateInventory(
      input.product_id,
      input.warehouse_id,
      input.tracking_type,
    );

    switch (input.tracking_type) {
      case ProductTrackingType.SIMPLE:
        inventory.quantity += input.quantity;
        break;

      case ProductTrackingType.SERIALIZED:
        this.addSerials(inventory, input);
        break;

      case ProductTrackingType.LOT_TRACKED:
        this.addLot(inventory, input);
        break;

      case ProductTrackingType.EXPIRABLE:
        this.addExpiration(inventory, input);
        break;

      default:
        throw new BadRequestException('Unsupported tracking type');
    }

    return inventory.save();
  }

 
  async decreaseStock(input: StockMutationInput) {
    const inventory = await this.inventoryModel.findOne({
      product_id: input.product_id,
      warehouse_id: input.warehouse_id,
    });

    if (!inventory) {
      throw new NotFoundException('Inventory not found');
    }

    switch (input.tracking_type) {
      case ProductTrackingType.SIMPLE:
        if (inventory.quantity < input.quantity) {
          throw new BadRequestException('Not enough stock');
        }
        inventory.quantity -= input.quantity;
        break;

      case ProductTrackingType.SERIALIZED:
        this.consumeSerials(inventory, input);
        break;

      case ProductTrackingType.LOT_TRACKED:
        this.consumeLot(inventory, input);
        break;

      case ProductTrackingType.EXPIRABLE:
        this.consumeExpiration(inventory, input);
        break;

      default:
        throw new BadRequestException('Unsupported tracking type');
    }

    return inventory.save();
  }

  async checkAvailability(input: StockMutationInput): Promise<boolean> {
    const inventory = await this.inventoryModel.findOne({
      product_id: input.product_id,
      warehouse_id: input.warehouse_id,
    });

    if (!inventory) return false;

    switch (input.tracking_type) {
      case ProductTrackingType.SIMPLE:
        return inventory.quantity >= input.quantity;

      case ProductTrackingType.SERIALIZED:
        return (
          inventory.serials.filter(s => s.status === 'AVAILABLE').length >=
          input.quantity
        );

      case ProductTrackingType.LOT_TRACKED: {
        const lot = inventory.lots.find(
          l => l.lot_code === input.lot_code,
        );
        return !!lot && lot.quantity >= input.quantity;
      }

      case ProductTrackingType.EXPIRABLE: {
        const total = inventory.expirations.reduce(
          (sum, e) => sum + e.quantity,
          0,
        );
        return total >= input.quantity;
      }

      default:
        return false;
    }
  }


  private async getOrCreateInventory(
    productId: Types.ObjectId,
    warehouseId: Types.ObjectId,
    trackingType: ProductTrackingType,
  ) {
    let inventory = await this.inventoryModel.findOne({
      product_id: productId,
      warehouse_id: warehouseId,
    });

    if (!inventory) {
      inventory = await this.inventoryModel.create({
        product_id: productId,
        warehouse_id: warehouseId,
        tracking_type: trackingType,
        quantity: 0,
        serials: [],
        lots: [],
        expirations: [],
      });
    }

    return inventory;
  }

  private addSerials(inventory: Inventory, input: StockMutationInput) {
    if (
      !input.serial_numbers ||
      input.serial_numbers.length !== input.quantity
    ) {
      throw new BadRequestException('Serial numbers count mismatch');
    }

    for (const serial of input.serial_numbers) {
      if (inventory.serials.some(s => s.serial === serial)) {
        throw new BadRequestException(`Serial already exists: ${serial}`);
      }
      inventory.serials.push({ serial, status: 'AVAILABLE' });
    }
  }

  private consumeSerials(inventory: Inventory, input: StockMutationInput) {
    if (!input.serial_numbers) {
      throw new BadRequestException('Serial numbers required');
    }

    for (const serial of input.serial_numbers) {
      const found = inventory.serials.find(
        s => s.serial === serial && s.status === 'AVAILABLE',
      );
      if (!found) {
        throw new BadRequestException(`Serial not available: ${serial}`);
      }
      found.status = 'SOLD';
    }
  }

  private addLot(inventory: Inventory, input: StockMutationInput) {
    if (!input.lot_code) {
      throw new BadRequestException('Lot code required');
    }

    const lot = inventory.lots.find(l => l.lot_code === input.lot_code);
    if (lot) {
      lot.quantity += input.quantity;
    } else {
      inventory.lots.push({
        lot_code: input.lot_code,
        quantity: input.quantity,
      });
    }
  }

  private consumeLot(inventory: Inventory, input: StockMutationInput) {
    if (!input.lot_code) {
      throw new BadRequestException('Lot code required');
    }

    const lot = inventory.lots.find(l => l.lot_code === input.lot_code);
    if (!lot || lot.quantity < input.quantity) {
      throw new BadRequestException('Not enough lot stock');
    }

    lot.quantity -= input.quantity;
  }

  private addExpiration(inventory: Inventory, input: StockMutationInput) {
    if (!input.expiration_date) {
      throw new BadRequestException('Expiration date required');
    }

    const existing = inventory.expirations.find(
      e =>
        e.expiration_date.getTime() ===
        input.expiration_date!.getTime(),
    );

    if (existing) {
      existing.quantity += input.quantity;
    } else {
      inventory.expirations.push({
        expiration_date: input.expiration_date,
        quantity: input.quantity,
      });
    }
  }

  private consumeExpiration(inventory: Inventory, input: StockMutationInput) {
    let remaining = input.quantity;

    const fifo = inventory.expirations
      .filter(e => e.quantity > 0)
      .sort(
        (a, b) =>
          a.expiration_date.getTime() -
          b.expiration_date.getTime(),
      );

    for (const exp of fifo) {
      if (remaining <= 0) break;

      const used = Math.min(exp.quantity, remaining);
      exp.quantity -= used;
      remaining -= used;
    }

    if (remaining > 0) {
      throw new BadRequestException('Not enough unexpired stock');
    }
  }
}
