/* eslint-disable prettier/prettier */
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ collection: 'warehouses', timestamps: true })
export class Warehouse extends Document {
  @Prop({ required: true })
  name: string;
}

export const WarehouseSchema = SchemaFactory.createForClass(Warehouse);