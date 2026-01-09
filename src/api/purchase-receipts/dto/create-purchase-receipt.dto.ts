/* eslint-disable prettier/prettier */
import {
  IsArray,
  IsDateString,
  IsEnum,
  IsMongoId,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ProductTrackingType } from 'src/common/enum/product-tracking-type.enum';

class PurchaseReceiptLineDto {
  @IsMongoId()
  product_id: string;

  @IsNumber()
  quantity: number;

  @IsNumber()
  unit_price: number;

  @IsEnum(ProductTrackingType)
  tracking_type: ProductTrackingType;

  @IsOptional()
  expiration_date?: string;

  @IsOptional()
  lot_code?: string;

  @IsOptional()
  serial_numbers?: string[];
}

export class CreatePurchaseReceiptDto {
  @IsMongoId()
  supplier_id: string;

  @IsMongoId()
  warehouse_id: string;

  @IsDateString()
  receipt_date: string;

  @IsString()
  currency: string;

  @IsOptional()
  invoice_number?: string;

  @IsOptional()
  comment?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PurchaseReceiptLineDto)
  lines: PurchaseReceiptLineDto[];
}
