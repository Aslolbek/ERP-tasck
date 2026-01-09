/* eslint-disable prettier/prettier */
import { Controller, Get, Query } from '@nestjs/common';
import { DashboardService } from './dashboard.service';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly service: DashboardService) {}

  @Get('sales-summary')
  getSalesSummary(
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('warehouse_id') warehouseId?: string,
  ) {
    return this.service.salesSummary(from, to, warehouseId);
  }

  @Get('daily-sales')
  getDailySales(
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.service.dailySales(from, to);
  }

  @Get('top-products')
  getTopProducts() {
    return this.service.topProducts();
  }

  @Get('inventory-summary')
  getInventorySummary() {
    return this.service.inventorySummary();
  }

  @Get('purchase-summary')
  getPurchaseSummary() {
    return this.service.purchaseSummary();
  }
}
