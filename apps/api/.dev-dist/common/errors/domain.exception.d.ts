import { HttpException } from '@nestjs/common';
import type { ErrorCodeValue } from './error-codes';
export declare class DomainException extends HttpException {
    readonly code: ErrorCodeValue;
    readonly details?: unknown | undefined;
    constructor(code: ErrorCodeValue, message: string, status: number, details?: unknown | undefined);
}
