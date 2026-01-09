/* eslint-disable prettier/prettier */
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { DocumentStatus } from 'src/common/enum/document-status.enum';
import { ProductTrackingType } from 'src/common/enum/product-tracking-type.enum';

@Schema({ timestamps: true })
export class Sale extends Document {
  @Prop({ type: Types.ObjectId, required: true })
  warehouse_id: Types.ObjectId;

  @Prop({ type: Date, required: true })
  sale_date: Date;

  @Prop({ type: String, required: true })
  currency: string;

  @Prop({
    type: String,
    enum: Object.values(DocumentStatus),
    required: true,
  })
  status: DocumentStatus;

  @Prop({ type: Types.ObjectId })
  customer_id?: Types.ObjectId;

  @Prop()
  comment?: string;

  @Prop({ type: Types.ObjectId })
  created_by: Types.ObjectId;

  @Prop({ type: Types.ObjectId })
  confirmed_by?: Types.ObjectId;

  @Prop({ type: Date })
  confirmed_at?: Date;

  @Prop({ type: Types.ObjectId })
  cancelled_by?: Types.ObjectId;

  @Prop({ type: Date })
  cancelled_at?: Date;

  @Prop()
  cancellation_reason?: string;

  @Prop({
    type: [
      {
        product_id: { type: Types.ObjectId, required: true },
        quantity: { type: Number, required: true },
        unit_price: { type: Number, required: true },
        tracking_type: {
          type: String,
          enum: Object.values(ProductTrackingType),
          required: true,
        },
        serial_numbers: [String],
        lot_code: String,
        expiration_date: Date,
      },
    ],
    required: true,
  })
  lines: {
    product_id: Types.ObjectId;
    quantity: number;
    unit_price: number;
    tracking_type: ProductTrackingType;
    serial_numbers?: string[];
    lot_code?: string;
    expiration_date?: Date;
  }[];
}

export const SaleSchema = SchemaFactory.createForClass(Sale);
