import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import { DomainException } from '../errors/domain.exception';
import { ErrorCode } from '../errors/error-codes';
import type { ContextualRequest } from './request-context';

interface ValidationPayload {
  message?: string | string[];
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const request = context.getRequest<ContextualRequest>();
    const response = context.getResponse<FastifyReply>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code: string = ErrorCode.INTERNAL_ERROR;
    let message = 'An unexpected error occurred';
    let details: unknown;

    if (exception instanceof DomainException) {
      status = exception.getStatus();
      code = exception.code;
      message = exception.message;
      details = exception.details;
    } else if (exception instanceof HttpException) {
      status = exception.getStatus();
      code = status === HttpStatus.BAD_REQUEST
        ? ErrorCode.VALIDATION_FAILED
        : status === HttpStatus.NOT_FOUND
          ? ErrorCode.RESOURCE_NOT_FOUND
          : ErrorCode.INTERNAL_ERROR;
      const payload = exception.getResponse();
      if (typeof payload === 'string') {
        message = payload;
      } else {
        const validationPayload = payload as ValidationPayload;
        message = Array.isArray(validationPayload.message)
          ? 'Request validation failed'
          : validationPayload.message ?? exception.message;
        details = Array.isArray(validationPayload.message) ? validationPayload.message : undefined;
      }
    }

    void response.status(status).send({
      error: {
        code,
        message,
        ...(details === undefined ? {} : { details }),
        requestId: request.context.requestId,
      },
    });
  }
}
