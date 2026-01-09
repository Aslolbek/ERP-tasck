/* eslint-disable prettier/prettier */
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsObject,
  IsMongoId,
} from 'class-validator';
import { ProductTrackingType } from 'src/common/enum/product-tracking-type.enum';

export class CreateProductDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  sku: string;

  @IsString()
  unit_of_measure: string;

  @IsEnum(ProductTrackingType)
  tracking_type: ProductTrackingType;

  @IsOptional()
  @IsMongoId()
  parent_product_id?: string;

  @IsOptional()
  @IsObject()
  variant_attributes?: Record<string, string>;

  @IsOptional()
  @IsString()
  barcode?: string;

  @IsOptional()
  min_stock_level?: number;

  @IsOptional()
  sale_price_default?: number;

  @IsOptional()
  purchase_price_default?: number;
}
