"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var GlobalExceptionFilter_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.GlobalExceptionFilter = void 0;
// apps/api/src/common/http/global-exception.filter.ts
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const domain_exception_1 = require("../errors/domain.exception");
const error_codes_1 = require("../errors/error-codes");
let GlobalExceptionFilter = GlobalExceptionFilter_1 = class GlobalExceptionFilter {
    logger = new common_1.Logger(GlobalExceptionFilter_1.name);
    catch(exception, host) {
        const context = host.switchToHttp();
        const request = context.getRequest();
        const response = context.getResponse();
        let status = common_1.HttpStatus.INTERNAL_SERVER_ERROR;
        let code = error_codes_1.ErrorCode.INTERNAL_ERROR;
        let message = 'An unexpected error occurred';
        let details;
        let retryable = false;
        // Detect language header (en | hi | or)
        const acceptLang = String(request.headers['accept-language'] || 'en').toLowerCase();
        const lang = acceptLang.startsWith('or') ? 'or' : acceptLang.startsWith('hi') ? 'hi' : 'en';
        if (exception instanceof domain_exception_1.DomainException) {
            status = exception.getStatus();
            code = exception.code;
            message = exception.message;
            details = exception.details;
        }
        else if (exception instanceof client_1.Prisma.PrismaClientKnownRequestError) {
            // Map Prisma Database Errors into clean HTTP codes
            if (exception.code === 'P2002') {
                status = common_1.HttpStatus.CONFLICT;
                code = error_codes_1.ErrorCode.HL_PTS_002;
                message = 'A duplicate record or concurrency conflict occurred';
                details = { target: exception.meta?.target };
            }
            else if (exception.code === 'P2025') {
                status = common_1.HttpStatus.NOT_FOUND;
                code = error_codes_1.ErrorCode.RESOURCE_NOT_FOUND;
                message = 'The requested resource was not found';
            }
            else if (exception.code === 'P2003') {
                status = common_1.HttpStatus.UNPROCESSABLE_ENTITY;
                code = error_codes_1.ErrorCode.VALIDATION_FAILED;
                message = 'Foreign key constraint failed';
            }
            else {
                status = common_1.HttpStatus.INTERNAL_SERVER_ERROR;
                code = error_codes_1.ErrorCode.HL_SYS_003;
                message = 'Database operation failed';
                this.logger.error(`[DB] Prisma error ${exception.code} on ${request.method} ${request.url}: ${exception.message}`, exception.meta);
            }
        }
        else if (exception instanceof common_1.HttpException) {
            status = exception.getStatus();
            code = status === common_1.HttpStatus.BAD_REQUEST
                ? error_codes_1.ErrorCode.VALIDATION_FAILED
                : status === common_1.HttpStatus.NOT_FOUND
                    ? error_codes_1.ErrorCode.RESOURCE_NOT_FOUND
                    : status === common_1.HttpStatus.FORBIDDEN
                        ? error_codes_1.ErrorCode.AUTH_FORBIDDEN
                        : status === common_1.HttpStatus.UNAUTHORIZED
                            ? error_codes_1.ErrorCode.AUTH_TOKEN_INVALID
                            : error_codes_1.ErrorCode.INTERNAL_ERROR;
            const payload = exception.getResponse();
            if (typeof payload === 'string') {
                message = payload;
            }
            else {
                const validationPayload = payload;
                message = Array.isArray(validationPayload.message)
                    ? 'Request validation failed'
                    : validationPayload.message ?? exception.message;
                details = Array.isArray(validationPayload.message) ? validationPayload.message : undefined;
            }
        }
        else {
            // Unexpected programmer bug or fatal crash
            const err = exception;
            this.logger.error(`[CRITICAL] Unhandled Exception on ${request.method} ${request.url} - RequestID: ${request.context?.requestId}`, err?.stack || String(exception));
        }
        // Resolve mapped HL code for localization registry lookup
        const canonicalHlCode = error_codes_1.HL_CODE_MAP[code] || code;
        const registryEntry = error_codes_1.ERROR_REGISTRY[canonicalHlCode];
        if (registryEntry) {
            retryable = registryEntry.retryable;
            if (registryEntry.message[lang]) {
                message = registryEntry.message[lang];
            }
        }
        const requestId = request.context?.requestId || 'req_unknown';
        const supportRef = `${canonicalHlCode}-${requestId.slice(0, 8)}`;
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
};
exports.GlobalExceptionFilter = GlobalExceptionFilter;
exports.GlobalExceptionFilter = GlobalExceptionFilter = GlobalExceptionFilter_1 = __decorate([
    (0, common_1.Catch)()
], GlobalExceptionFilter);
//# sourceMappingURL=global-exception.filter.js.map