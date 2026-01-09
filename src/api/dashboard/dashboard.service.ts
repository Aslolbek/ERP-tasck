/* eslint-disable prettier/prettier */
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { DocumentStatus } from 'src/common/enum/document-status.enum';
import { Sale } from '../sales/schema/sale.schema';
import { PurchaseReceipt } from '../purchase-receipts/schemas/purchase-receipt.schema';
import { Inventory } from '../inventory/schemas/inventory.schema';
import { Product } from '../products/schemas/product.schema';


type SalesSummaryResult = {
  totalAmount: number;
  salesCount: number;
  averageSaleValue: number;
};

type DailySalesResult = {
  date: string;
  totalAmount: number;
  count: number;
};

type TopProductResult = {
  product_id: Types.ObjectId;
  product_name: string;
  quantity: number;
  revenue: number;
};

type InventorySummaryResult = {
  totalSkus: number;
  stockByWarehouse: {
    _id: Types.ObjectId;
    totalQuantity: number;
  }[];
  lowStock: {
    product_id: Types.ObjectId;
    product_name: string;
    quantity: number;
    min_stock_level: number;
  }[];
};

type PurchaseSummaryResult = {
  product_id: Types.ObjectId;
  product_name: string;
  quantity: number;
  totalCost: number;
};

@Injectable()
export class DashboardService {
  constructor(
    @InjectModel(Sale.name)
    private readonly saleModel: Model<Sale>,

    @InjectModel(PurchaseReceipt.name)
    private readonly receiptModel: Model<PurchaseReceipt>,

    @InjectModel(Inventory.name)
    private readonly inventoryModel: Model<Inventory>,

    @InjectModel(Product.name)
    private readonly productModel: Model<Product>,
  ) {}

  async salesSummary(
    from?: string,
    to?: string,
    warehouseId?: string,
  ): Promise<SalesSummaryResult> {
    const match: {
      status: DocumentStatus;
      warehouse_id?: Types.ObjectId;
      sale_date?: {
        $gte?: Date;
        $lte?: Date;
      };
    } = {
      status: DocumentStatus.CONFIRMED,
    };

    if (warehouseId) {
      match.warehouse_id = new Types.ObjectId(warehouseId);
    }

    if (from || to) {
      match.sale_date = {};
      if (from) match.sale_date.$gte = new Date(from);
      if (to) match.sale_date.$lte = new Date(to);
    }

    const result = await this.saleModel.aggregate<SalesSummaryResult>([
      { $match: match },
      { $unwind: '$lines' },
      {
        $group: {
          _id: null,
          totalAmount: {
            $sum: {
              $multiply: ['$lines.quantity', '$lines.unit_price'],
            },
          },
          salesCount: { $addToSet: '$_id' },
        },
      },
      {
        $project: {
          _id: 0,
          totalAmount: 1,
          salesCount: { $size: '$salesCount' },
          averageSaleValue: {
            $cond: [
              { $eq: [{ $size: '$salesCount' }, 0] },
              0,
              {
                $divide: [
                  '$totalAmount',
                  { $size: '$salesCount' },
                ],
              },
            ],
          },
        },
      },
    ]);

    return result[0] ?? {
      totalAmount: 0,
      salesCount: 0,
      averageSaleValue: 0,
    };
  }

  async dailySales(
    from?: string,
    to?: string,
  ): Promise<DailySalesResult[]> {
    const match: {
      status: DocumentStatus;
      sale_date?: {
        $gte?: Date;
        $lte?: Date;
      };
    } = {
      status: DocumentStatus.CONFIRMED,
    };

    if (from || to) {
      match.sale_date = {};
      if (from) match.sale_date.$gte = new Date(from);
      if (to) match.sale_date.$lte = new Date(to);
    }

    return this.saleModel.aggregate<DailySalesResult>([
      { $match: match },
      { $unwind: '$lines' },
      {
        $group: {
          _id: {
            date: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: '$sale_date',
              },
            },
          },
          totalAmount: {
            $sum: {
              $multiply: ['$lines.quantity', '$lines.unit_price'],
            },
          },
          count: { $addToSet: '$_id' },
        },
      },
      {
        $project: {
          _id: 0,
          date: '$_id.date',
          totalAmount: 1,
          count: { $size: '$count' },
        },
      },
      { $sort: { date: 1 } },
    ]);
  }

  async topProducts(): Promise<TopProductResult[]> {
    return this.saleModel.aggregate<TopProductResult>([
      { $match: { status: DocumentStatus.CONFIRMED } },
      { $unwind: '$lines' },
      {
        $group: {
          _id: '$lines.product_id',
          quantity: { $sum: '$lines.quantity' },
          revenue: {
            $sum: {
              $multiply: ['$lines.quantity', '$lines.unit_price'],
            },
          },
        },
      },
      { $sort: { quantity: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'products',
          localField: '_id',
          foreignField: '_id',
          as: 'product',
        },
      },
      { $unwind: '$product' },
      {
        $project: {
          product_id: '$_id',
          product_name: '$product.name',
          quantity: 1,
          revenue: 1,
        },
      },
    ]);
  }


  async inventorySummary(): Promise<InventorySummaryResult> {
    const totalSkus = await this.productModel.countDocuments({
      is_active: true,
    });

    const stockByWarehouse = await this.inventoryModel.aggregate<{
      _id: Types.ObjectId;
      totalQuantity: number;
    }>([
      {
        $group: {
          _id: '$warehouse_id',
          totalQuantity: { $sum: '$quantity' },
        },
      },
    ]);

    const lowStock = await this.inventoryModel.aggregate<{
      product_id: Types.ObjectId;
      product_name: string;
      quantity: number;
      min_stock_level: number;
    }>([
      {
        $lookup: {
          from: 'products',
          localField: 'product_id',
          foreignField: '_id',
          as: 'product',
        },
      },
      { $unwind: '$product' },
      {
        $match: {
          $expr: {
            $lt: ['$quantity', '$product.min_stock_level'],
          },
        },
      },
      {
        $project: {
          product_id: 1,
          product_name: '$product.name',
          quantity: 1,
          min_stock_level: '$product.min_stock_level',
        },
      },
    ]);

    return {
      totalSkus,
      stockByWarehouse,
      lowStock,
    };
  }

  async purchaseSummary(): Promise<PurchaseSummaryResult[]> {
    return this.receiptModel.aggregate<PurchaseSummaryResult>([
      { $match: { status: DocumentStatus.CONFIRMED } },
      { $unwind: '$lines' },
      {
        $group: {
          _id: '$lines.product_id',
          quantity: { $sum: '$lines.quantity' },
          totalCost: {
            $sum: {
              $multiply: ['$lines.quantity', '$lines.unit_price'],
            },
          },
        },
      },
      { $sort: { quantity: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'products',
          localField: '_id',
          foreignField: '_id',
          as: 'product',
        },
      },
      { $unwind: '$product' },
      {
        $project: {
          product_id: '$_id',
          product_name: '$product.name',
          quantity: 1,
          totalCost: 1,
        },
      },
    ]);
  }
}
