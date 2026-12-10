import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { FastifyRequest } from 'fastify';

type RequestWithPrincipal = FastifyRequest & {
  principal?: { userId?: string };
  body?: Record<string, unknown>;
};

@Injectable()
export class DistributedThrottlerGuard extends ThrottlerGuard {
  protected override async getTracker(req: Record<string, unknown>): Promise<string> {
    const request = req as unknown as RequestWithPrincipal;
    const userId = request.principal?.userId;
    if (userId) return `user:${userId}`;

    const ip =
      request.ip ||
      (Array.isArray(request.headers?.['x-forwarded-for'])
        ? request.headers['x-forwarded-for'][0]
        : typeof request.headers?.['x-forwarded-for'] === 'string'
          ? request.headers['x-forwarded-for'].split(',')[0]?.trim()
          : undefined) ||
      'unknown';

    const body = request.body;
    const identifier =
      body && typeof body === 'object'
        ? String(body.email ?? body.phone ?? body.identifier ?? '')
            .trim()
            .toLowerCase()
        : '';

    return identifier ? `ip:${ip}:id:${identifier}` : `ip:${ip}`;
  }
}
