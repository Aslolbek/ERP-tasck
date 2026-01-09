/* eslint-disable prettier/prettier */
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { DocumentStatus } from 'src/common/enum/document-status.enum';
import { ProductTrackingType } from 'src/common/enum/product-tracking-type.enum';

@Schema({ timestamps: true })
export class PurchaseReceipt extends Document {
  @Prop({ type: Types.ObjectId, required: true })
  supplier_id: Types.ObjectId;

  @Prop({ type: Types.ObjectId, required: true })
  warehouse_id: Types.ObjectId;

  @Prop({ required: true })
  receipt_date: Date;

  @Prop({ required: true })
  currency: string;

  @Prop()
  invoice_number?: string;

  @Prop()
  comment?: string;

  @Prop({
    type: String,
    enum: Object.values(DocumentStatus),
    default: DocumentStatus.DRAFT,
  })
  status: DocumentStatus;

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
        expiration_date: Date,
        lot_code: String,
        serial_numbers: [String],
      },
    ],
    required: true,
  })
  lines: {
    product_id: Types.ObjectId;
    quantity: number;
    unit_price: number;
    tracking_type: ProductTrackingType;
    expiration_date?: Date;
    lot_code?: string;
    serial_numbers?: string[];
  }[];

  @Prop({ type: Types.ObjectId })
  created_by: Types.ObjectId;

  @Prop({ type: Types.ObjectId })
  confirmed_by?: Types.ObjectId;

  @Prop()
  confirmed_at?: Date;

  @Prop({ type: Types.ObjectId })
  cancelled_by?: Types.ObjectId;

  @Prop()
  cancelled_at?: Date;

  @Prop()
  cancellation_reason?: string;
}

export const PurchaseReceiptSchema =
  SchemaFactory.createForClass(PurchaseReceipt);
