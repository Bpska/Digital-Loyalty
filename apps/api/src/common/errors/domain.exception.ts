import { HttpException } from '@nestjs/common';
import type { ErrorCodeValue } from './error-codes';

export class DomainException extends HttpException {
  constructor(
    public readonly code: ErrorCodeValue,
    message: string,
    status: number,
    public readonly details?: unknown,
  ) {
    super(message, status);
  }
}
