/* eslint-disable prettier/prettier */
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Supplier, SupplierSchema } from './supplier.schema';
import { Warehouse, WarehouseSchema } from './warehouse.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Supplier.name, schema: SupplierSchema },
      { name: Warehouse.name, schema: WarehouseSchema },
    ]),
  ],
  exports: [MongooseModule], // 👈 boshqalarga ham ochiq
})
export class MasterDataModule {}