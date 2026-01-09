/* eslint-disable prettier/prettier */
import { IsNotEmpty, IsString } from 'class-validator';

export class CancelSaleDto {
  @IsString()
  @IsNotEmpty()
  reason: string;
}
