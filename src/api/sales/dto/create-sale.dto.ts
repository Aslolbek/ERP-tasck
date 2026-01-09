/* eslint-disable prettier/prettier */
import {
  IsArray,
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ProductTrackingType } from 'src/common/enum/product-tracking-type.enum';

class SaleLineDto {
  @IsString()
  product_id: string;

  @IsNumber()
  quantity: number;

  @IsNumber()
  unit_price: number;

  @IsEnum(ProductTrackingType)
  tracking_type: ProductTrackingType;

  @IsOptional()
  @IsArray()
  serial_numbers?: string[];

  @IsOptional()
  @IsString()
  lot_code?: string;

  @IsOptional()
  @IsDateString()
  expiration_date?: string;
}

export class CreateSaleDto {
  @IsString()
  warehouse_id: string;

  @IsDateString()
  sale_date: string;

  @IsString()
  currency: string;

  @IsOptional()
  @IsString()
  customer_id?: string;

  @IsOptional()
  @IsString()
  comment?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SaleLineDto)
  lines: SaleLineDto[];
}
