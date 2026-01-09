/* eslint-disable prettier/prettier */
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class AppLoggerService {
  private readonly logger = new Logger('ERP');

  info(action: string, payload?: any) {
    this.logger.log(
      payload ? `${action} | ${JSON.stringify(payload)}` : action,
    );
  }

  warn(action: string, payload?: any) {
    this.logger.warn(
      payload ? `${action} | ${JSON.stringify(payload)}` : action,
    );
  }

  error(action: string, payload?: any) {
    this.logger.error(
      payload ? `${action} | ${JSON.stringify(payload)}` : action,
    );
  }

  debug(action: string, payload?: any) {
    this.logger.debug(
      payload ? `${action} | ${JSON.stringify(payload)}` : action,
    );
  }
}
