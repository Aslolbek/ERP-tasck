/* eslint-disable prettier/prettier */
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ProductTrackingType } from 'src/common/enum/product-tracking-type.enum';

@Schema({ timestamps: true })
export class Product extends Document {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true, unique: true })
  sku: string;

  @Prop({ required: true })
  unit_of_measure: string;

  @Prop({
    type: String,
    enum: ProductTrackingType,
    required: true,
  })
  tracking_type: ProductTrackingType;

  @Prop({ type: Types.ObjectId, ref: 'Product' })
  parent_product_id?: Types.ObjectId;

  @Prop({ type: Object })
  variant_attributes?: Record<string, string>;

  @Prop()
  barcode?: string;

  @Prop()
  min_stock_level?: number;

  @Prop()
  sale_price_default?: number;

  @Prop()
  purchase_price_default?: number;

  @Prop({ default: true })
  is_active: boolean;

  @Prop({ default: false })
  is_deleted: boolean;

  @Prop({ default: false })
  used_in_documents: boolean;
}

export const ProductSchema = SchemaFactory.createForClass(Product);
