/* eslint-disable prettier/prettier */
import {
  Body,
  Controller,
  Param,
  Post,
} from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { SalesService } from './sales.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { CancelSaleDto } from './dto/cancel-sale.dto';

@Controller('sales')
export class SalesController {
  constructor(
    private readonly service: SalesService,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  @Post()
  create(
    @Body() dto: CreateSaleDto,
    @Body('userId') userId: string,
  ) {
    return this.service.createDraft(dto, userId);
  }

  @Post(':id/confirm')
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
    @Body() dto: CancelSaleDto,
    @Body('userId') userId: string,
  ) {
    return await this.service.cancel(
        id,
        dto.reason,
        userId,
      );
  }
}
