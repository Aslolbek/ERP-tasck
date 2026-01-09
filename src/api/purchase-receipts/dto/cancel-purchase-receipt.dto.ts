/* eslint-disable prettier/prettier */
import { IsNotEmpty, IsString } from 'class-validator';

export class CancelPurchaseReceiptDto {
  @IsString()
  @IsNotEmpty()
  reason: string;
}
