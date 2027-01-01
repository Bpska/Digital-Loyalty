import { Inject, Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { ThrottlerGuard, type ThrottlerRequest } from '@nestjs/throttler';
import type { FastifyRequest } from 'fastify';

type RequestWithPrincipal = FastifyRequest & {
  principal?: { userId?: string };
  body?: Record<string, unknown>;
};

/** Requests a minute for a signed-in person; everyone else keeps the default. */
const SIGNED_IN_PER_MINUTE = 600;
const DEFAULT_PER_MINUTE = 120;

@Injectable()
export class DistributedThrottlerGuard extends ThrottlerGuard {
  @Optional() @Inject(JwtService) private readonly jwt?: JwtService;
  @Optional() @Inject(ConfigService) private readonly config?: ConfigService;

  /**
   * This guard runs before sign-in is checked, so it reads the token itself. Only a correctly
   * signed token counts; a made-up one is limited like any anonymous caller.
   */
  private signedInUser(request: RequestWithPrincipal): string | null {
    const [type, token] = String(request.headers?.authorization ?? '').split(' ');
    if (type !== 'Bearer' || !token || !this.jwt || !this.config) return null;
    try {
      return this.jwt.verify<{ sub?: string }>(token, { secret: this.config.get<string>('JWT_ACCESS_SECRET')!, issuer: this.config.get<string>('JWT_ISSUER')!, audience: this.config.get<string>('JWT_AUDIENCE')! }).sub ?? null;
    } catch {
      return null;
    }
  }

  protected override handleRequest(props: ThrottlerRequest): Promise<boolean> {
    // Routes with their own stricter limit (sign-in, reviews) keep it.
    const request = props.context.switchToHttp().getRequest<RequestWithPrincipal>();
    const limit = props.limit === DEFAULT_PER_MINUTE && this.signedInUser(request) ? SIGNED_IN_PER_MINUTE : props.limit;
    return super.handleRequest({ ...props, limit });
  }

  protected override async getTracker(req: Record<string, unknown>): Promise<string> {
    const request = req as unknown as RequestWithPrincipal;
    // A whole cafe shares one internet address, so signed-in people are counted one by one.
    const userId = request.principal?.userId ?? this.signedInUser(request);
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
