/* eslint-disable prettier/prettier */
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ collection: 'suppliers', timestamps: true })
export class Supplier extends Document {
  @Prop({ required: true })
  name: string;
}

export const SupplierSchema = SchemaFactory.createForClass(Supplier);