/* eslint-disable prettier/prettier */
import {
  Body,
  Controller,
  Param,
  Post,
} from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { PurchaseReceiptsService } from './purchase-receipts.service';
import { CancelPurchaseReceiptDto } from './dto/cancel-purchase-receipt.dto';
import { CreatePurchaseReceiptDto } from './dto/create-purchase-receipt.dto';

@Controller('purchase-receipts')
export class PurchaseReceiptsController {
  constructor(
    private readonly service: PurchaseReceiptsService,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  @Post()
  create(
    @Body() dto: CreatePurchaseReceiptDto,
    @Body('userId') userId: string,
  ) {
    return this.service.createDraft(dto, userId);
  }

  @Post(':id/confirm')
async confirm(
  @Param('id') id: string,
  @Body('userId') userId: string,
) {
  return this.service.confirm(id, userId);
}

  @Post(':id/cancel')
async cancel(
  @Param('id') id: string,
  @Body() dto: CancelPurchaseReceiptDto,
  @Body('userId') userId: string,
) {
  return this.service.cancel(id, dto.reason, userId);
}
}
