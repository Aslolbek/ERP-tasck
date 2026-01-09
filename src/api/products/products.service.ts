/* eslint-disable prettier/prettier */
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Product } from './schemas/product.schema';
import { ClientSession, Model, Types } from 'mongoose';
import { CreateProductDto } from './dto/create-product.dto';
import { ProductTrackingType } from 'src/common/enum/product-tracking-type.enum';
import { UpdateProductDto } from './dto/update-product.dto';
import { AppLoggerService } from 'src/common/logger/app-logger.service';

@Injectable()
export class ProductsService {
    constructor(
    @InjectModel(Product.name)
    private readonly productModel: Model<Product>,
    private readonly logger: AppLoggerService,
  ) {}

  async create(dto: CreateProductDto): Promise<Product> {
    const existing = await this.productModel.findOne({ sku: dto.sku });
    if (existing) {
      throw new BadRequestException('SKU must be unique');
    }

    if (dto.tracking_type === ProductTrackingType.VARIANT) {
      if (!dto.variant_attributes) {
        throw new BadRequestException(
          'Variant parent must have variant attributes',
        );
      }
    }

    if (dto.parent_product_id) {
      const parent = await this.productModel.findById(
        dto.parent_product_id,
      );
      if (!parent || parent.tracking_type !== ProductTrackingType.VARIANT) {
        throw new BadRequestException(
          'Parent product must be VARIANT type',
        );
      }
    }

    const product = await this.productModel.create(dto);

    this.logger.info('PRODUCT_CREATED', {
    product_id: product._id,
    sku: product.sku,
    tracking_type: product.tracking_type,
    parent_product_id: product.parent_product_id ?? null,
  });

    return product
  }

  async update(id: string, dto: UpdateProductDto) {
    const product = await this.productModel.findById(id);
    if (!product) throw new NotFoundException('Product not found');

    if (product.tracking_type === ProductTrackingType.VARIANT &&
        product.parent_product_id == null &&
        dto.variant_attributes === undefined) {
      throw new BadRequestException(
        'Variant parent must keep variant attributes',
      );
    }

    Object.assign(product, dto);
    return product.save();
  }

  async softDelete(id: string) {
  const product = await this.productModel.findById(id);
  if (!product) throw new NotFoundException('Product not found');

  if (product.used_in_documents) {
    product.is_active = false;

    const saved = await product.save();

    this.logger.info('PRODUCT_DEACTIVATED', {
      product_id: id,
      reason: 'USED_IN_DOCUMENTS',
    });

    return saved;
  }

  product.is_deleted = true;
  product.is_active = false;

  const saved = await product.save();

  this.logger.info('PRODUCT_SOFT_DELETED', {
    product_id: id,
  });

  return saved;
}


  async findById(
  id: Types.ObjectId,
): Promise<Product> {
  const product = await this.productModel.findById(id);

  if (!product) {
    throw new NotFoundException('Product not found');
  }

  return product; // 🔥 ENG MUHIM QATOR
}

  async markUsed(
    productId: Types.ObjectId,
    session?: ClientSession,
  ): Promise<void> {
    await this.productModel.updateOne(
      { _id: productId },
      { $set: { used_in_documents: true } },
      session ? { session } : undefined,
    );
  }
}
