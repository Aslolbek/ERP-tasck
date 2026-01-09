/* eslint-disable prettier/prettier */
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';

if (exception instanceof HttpException) {
  status = exception.getStatus();
  const res = exception.getResponse();

  if (typeof res === 'string') {
    message = res;
  } else if (typeof res === 'object' && res !== null) {
    const responseObj = res as Record<string, any>;

    if (typeof responseObj.message === 'string') {
      message = responseObj.message;
    } else if (Array.isArray(responseObj.message)) {
      message = responseObj.message.join(', ');
    }
  }
}



    response.status(status).json({
      success: false,
      error: {
        message,
        statusCode: status,
        path: request.url,
        timestamp: new Date().toISOString(),
      },
    });
  }
}
