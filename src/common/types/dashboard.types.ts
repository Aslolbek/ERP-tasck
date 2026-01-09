/* eslint-disable prettier/prettier */
import { Types } from 'mongoose';

export type SalesSummaryResult = {
  totalAmount: number;
  salesCount: number;
  averageSaleValue: number;
};

export type DailySalesResult = {
  date: string;
  totalAmount: number;
  count: number;
};

export type TopProductResult = {
  product_id: Types.ObjectId;
  product_name: string;
  quantity: number;
  revenue: number;
};

export type InventorySummaryResult = {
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

export type PurchaseSummaryResult = {
  product_id: Types.ObjectId;
  product_name: string;
  quantity: number;
  totalCost: number;
};
