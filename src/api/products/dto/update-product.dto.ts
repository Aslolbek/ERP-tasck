/* eslint-disable prettier/prettier */
import {
  IsOptional,
  IsString,
  IsObject,
} from 'class-validator';

export class UpdateProductDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  barcode?: string;

  @IsOptional()
  min_stock_level?: number;

  @IsOptional()
  sale_price_default?: number;

  @IsOptional()
  purchase_price_default?: number;

  @IsOptional()
  @IsObject()
  variant_attributes?: Record<string, string>;

  @IsOptional()
  is_active?: boolean;
}
