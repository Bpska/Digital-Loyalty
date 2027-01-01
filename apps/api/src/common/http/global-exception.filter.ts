// apps/api/src/common/http/global-exception.filter.ts
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import { Prisma } from '@prisma/client';
import { DomainException } from '../errors/domain.exception';
import { ErrorCode, ERROR_REGISTRY, HL_CODE_MAP } from '../errors/error-codes';
import type { ContextualRequest } from './request-context';

interface ValidationPayload {
  message?: string | string[];
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const request = context.getRequest<ContextualRequest>();
    const response = context.getResponse<FastifyReply>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code: string = ErrorCode.INTERNAL_ERROR;
    let message = 'An unexpected error occurred';
    let details: unknown;
    let retryable = false;

    // Detect language header (en | hi | or)
    const acceptLang = String(request.headers['accept-language'] || 'en').toLowerCase();
    const lang = acceptLang.startsWith('or') ? 'or' : acceptLang.startsWith('hi') ? 'hi' : 'en';

    if (exception instanceof DomainException) {
      status = exception.getStatus();
      code = exception.code;
      message = exception.message;
      details = exception.details;
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      // Map Prisma Database Errors into clean HTTP codes
      if (exception.code === 'P2002') {
        status = HttpStatus.CONFLICT;
        code = ErrorCode.HL_PTS_002;
        message = 'A duplicate record or concurrency conflict occurred';
        details = { target: exception.meta?.target };
      } else if (exception.code === 'P2025') {
        status = HttpStatus.NOT_FOUND;
        code = ErrorCode.RESOURCE_NOT_FOUND;
        message = 'The requested resource was not found';
      } else if (exception.code === 'P2003') {
        status = HttpStatus.UNPROCESSABLE_ENTITY;
        code = ErrorCode.VALIDATION_FAILED;
        message = 'Foreign key constraint failed';
      } else {
        status = HttpStatus.INTERNAL_SERVER_ERROR;
        code = ErrorCode.HL_SYS_003;
        message = 'Database operation failed';
        this.logger.error(
          `[DB] Prisma error ${exception.code} on ${request.method} ${request.url}: ${exception.message}`,
          exception.meta,
        );
      }
    } else if (exception instanceof HttpException) {
      status = exception.getStatus();
      code = status === HttpStatus.BAD_REQUEST
        ? ErrorCode.VALIDATION_FAILED
        : status === HttpStatus.NOT_FOUND
          ? ErrorCode.RESOURCE_NOT_FOUND
          : status === HttpStatus.CONFLICT
            ? ErrorCode.HL_PTS_002
            : status === HttpStatus.FORBIDDEN
              ? ErrorCode.AUTH_FORBIDDEN
              : status === HttpStatus.UNAUTHORIZED
                ? ErrorCode.AUTH_TOKEN_INVALID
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
    } else {
      // Unexpected programmer bug or fatal crash
      const err = exception as Error;
      this.logger.error(
        `[CRITICAL] Unhandled Exception on ${request.method} ${request.url} - RequestID: ${request.context?.requestId}`,
        err?.stack || String(exception),
      );
    }

    // Resolve mapped HL code for localization registry lookup
    const canonicalHlCode = HL_CODE_MAP[code] || code;
    const registryEntry = ERROR_REGISTRY[canonicalHlCode];
    if (registryEntry) {
      retryable = registryEntry.retryable;
      if (!(exception instanceof HttpException) && registryEntry.message[lang]) {
        message = registryEntry.message[lang];
      }
    }

    const requestId = request.context?.requestId || 'req_unknown';
    const supportRef = `${canonicalHlCode}-${requestId.slice(0, 8)}`;

    // A page route may already have promised HTML; the error is still sent as JSON.
    void response.header?.('content-type', 'application/json; charset=utf-8');
    void response.status(status).send({
      success: false,
      error: {
        code,
        message,
        ...(details === undefined ? {} : { details }),
        retryable,
        supportRef,
        requestId,
        timestamp: new Date().toISOString(),
      },
    });
  }
}
