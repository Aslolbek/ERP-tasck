/* eslint-disable prettier/prettier */
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ProductTrackingType } from 'src/common/enum/product-tracking-type.enum';

@Schema({ timestamps: true })
export class Inventory extends Document {
  @Prop({ type: Types.ObjectId, required: true, index: true })
  product_id: Types.ObjectId;

  @Prop({ type: Types.ObjectId, required: true, index: true })
  warehouse_id: Types.ObjectId;

  @Prop({
    type: String,
    enum: Object.values(ProductTrackingType),
    required: true,
  })
  tracking_type: ProductTrackingType;

  // ===== SIMPLE =====
  @Prop({ default: 0 })
  quantity: number;
  @Prop({
    type: [
      {
        serial: { type: String, required: true },
        status: {
          type: String,
          enum: ['AVAILABLE', 'SOLD'],
          default: 'AVAILABLE',
        },
      },
    ],
    default: [],
  })
  serials: {
    serial: string;
    status: 'AVAILABLE' | 'SOLD';
  }[];

  @Prop({
    type: [
      {
        lot_code: { type: String, required: true },
        quantity: { type: Number, required: true },
      },
    ],
    default: [],
  })
  lots: {
    lot_code: string;
    quantity: number;
  }[];

  @Prop({
    type: [
      {
        expiration_date: { type: Date, required: true },
        quantity: { type: Number, required: true },
      },
    ],
    default: [],
  })
  expirations: {
    expiration_date: Date;
    quantity: number;
  }[];
}

export const InventorySchema =
  SchemaFactory.createForClass(Inventory);

InventorySchema.index(
  { product_id: 1, warehouse_id: 1 },
  { unique: true },
);
