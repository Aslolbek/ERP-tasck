/* eslint-disable prettier/prettier */
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { MongooseModule } from '@nestjs/mongoose';
import { ProductsModule } from './products/products.module';
import { PurchaseReceiptsModule } from './purchase-receipts/purchase-receipts.module';
import { MasterDataModule } from 'src/common/master-data/master-data.module';
import { SalesModule } from './sales/sales.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { LoggerModule } from 'src/common/logger/logger.module';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { ResponseInterceptor } from 'src/common/interceptors/response.interceptor';

@Module({
  imports: [
    MongooseModule.forRoot('mongodb://localhost:27017/erp_task'),
    LoggerModule,
    ProductsModule,
    PurchaseReceiptsModule,
    MasterDataModule,
    SalesModule,
    DashboardModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseInterceptor,
    },

  ],
})
export class AppModule {}
