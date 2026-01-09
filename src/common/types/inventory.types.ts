/* eslint-disable prettier/prettier */
import { Types } from 'mongoose';
import { ProductTrackingType } from '../enum/product-tracking-type.enum';

export type StockMutationInput = {
  product_id: Types.ObjectId;
  warehouse_id: Types.ObjectId;
  quantity: number;
  tracking_type: ProductTrackingType;
  serial_numbers?: string[];
  lot_code?: string;
  expiration_date?: Date;
};