import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, throwError, from } from 'rxjs';
import { randomUUID } from 'node:crypto';
import { catchError, concatMap } from 'rxjs/operators';
import type { ContextualRequest } from '../http/request-context';
import {
  deriveSourcePanel,
  type RequestAuditStore,
  requestAuditStorage,
} from './audit-context';
import { AuditService } from './audit.service';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (v: string): boolean => UUID_REGEX.test(v);

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const SKIP_AUTO_AUDIT_PATHS = [
  '/api/v1/auth/refresh',
  '/api/v1/auth/otp/',
  '/api/v1/health',
  '/api/v1/customer/support/feedback',
];

function inferActionAndEntity(method: string, rawUrl: string): { action: string; entityType: string } {
  const cleanUrl = (rawUrl.split('?')[0] || '')
    .replace(/^\/api\/v1\/+/, '')
    .replace(/\/+$/, '');
  const segments = cleanUrl
    .split('/')
    .filter((seg) => seg && !isUuid(seg) && !/^\d+$/.test(seg));

  const isExport = method === 'GET' && /export|download/i.test(rawUrl);
  if (isExport) {
    const scope = segments.join('_').replace(/[^a-zA-Z0-9_]/g, '_').toUpperCase() || 'DATA';
    return {
      action: `${scope}_EXPORT`,
      entityType: segments[segments.length - 1] || 'Export',
    };
  }

  const verbMap: Record<string, string> = {
    POST: 'CREATE',
    PUT: 'UPDATE',
    PATCH: 'UPDATE',
    DELETE: 'DELETE',
  };
  const lastSeg = segments[segments.length - 1] || 'Record';
  const hasTrailingVerb = /^(approve|reject|revoke|restore|sync|finalize|void|cancel|invite|upload|complete|close|open)$/i.test(
    lastSeg,
  );

  const baseName = segments
    .map((s) => s.replace(/-/g, '_').toUpperCase())
    .join('_');

  const action = hasTrailingVerb
    ? baseName
    : `${baseName || 'BUSINESS_RECORD'}_${verbMap[method] || method}`;

  const entitySegment = hasTrailingVerb && segments.length >= 2 ? segments[segments.length - 2]! : lastSeg;
  const entityType = entitySegment
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');

  return {
    action: action.slice(0, 120),
    entityType: entityType.slice(0, 100) || 'Record',
  };
}

function extractTargetBusinessId(
  req: ContextualRequest,
  responseBody?: unknown,
): string | undefined {
  const principalBiz = req.context?.principal?.businessId;
  const rawUrl = req.url || '';

  // Master / Super Admin routes operating on a specific tenant
  if (rawUrl.startsWith('/api/v1/admin/') || rawUrl.startsWith('/api/v1/super-admin/')) {
    const params = (req.params || {}) as Record<string, unknown>;
    const resp = (responseBody && typeof responseBody === 'object' ? responseBody : {}) as Record<
      string,
      unknown
    >;

    if (typeof params.businessId === 'string' && isUuid(params.businessId)) {
      return params.businessId;
    }
    if (
      (rawUrl.startsWith('/api/v1/admin/businesses/') ||
        rawUrl.startsWith('/api/v1/super-admin/businesses/')) &&
      typeof params.id === 'string' &&
      isUuid(params.id)
    ) {
      return params.id;
    }
    if (typeof resp.businessId === 'string' && isUuid(resp.businessId)) {
      return resp.businessId;
    }
    return undefined;
  }

  return principalBiz;
}

function extractRecordId(
  req: ContextualRequest,
  responseBody?: unknown,
): string | undefined {
  const resp = (responseBody && typeof responseBody === 'object' ? responseBody : {}) as Record<
    string,
    unknown
  >;
  if (typeof resp.id === 'string' && resp.id.length > 0) return resp.id;
  const dataObj = (resp.data && typeof resp.data === 'object' ? resp.data : null) as Record<
    string,
    unknown
  > | null;
  if (dataObj && typeof dataObj.id === 'string') return dataObj.id;

  const params = (req.params || {}) as Record<string, unknown>;
  for (const key of ['id', 'membershipId', 'itemId', 'branchId', 'bookingId', 'staffId', 'serviceId']) {
    if (typeof params[key] === 'string' && (params[key] as string).length > 0) {
      return params[key] as string;
    }
  }
  return undefined;
}

@Injectable()
export class BusinessAuditInterceptor implements NestInterceptor {
  constructor(private readonly audit: AuditService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const req = context.switchToHttp().getRequest<ContextualRequest>();
    const principal = req.context?.principal;
    const rawIdem = req.headers['idempotency-key'];
    const idempotencyKey = typeof rawIdem === 'string' && rawIdem.trim() ? rawIdem.trim() : undefined;
    const userAgent = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : undefined;
    const actorRole =
      principal?.platformRole === 'SUPER_ADMIN' || principal?.platformRole === 'SUPPORT'
        ? principal.platformRole
        : principal?.membershipRole || principal?.platformRole;

    const store: RequestAuditStore = {
      requestId: randomUUID(),
      actorId: principal?.userId,
      actorRole,
      businessId: principal?.businessId,
      ipAddress: req.ip,
      sourcePanel: deriveSourcePanel({
        url: req.url,
        platformRole: principal?.platformRole,
        idempotencyKey,
        userAgent,
      }),
      idempotencyKey,
      method: req.method,
      url: req.url,
      auditRecordedCount: 0,
    };

    const rawUrl = req.url || '';
    const method = (req.method || 'GET').toUpperCase();
    const isSkipped = SKIP_AUTO_AUDIT_PATHS.some((prefix) => rawUrl.startsWith(prefix));
    const isExportRead =
      method === 'GET' && (/\/(export|download)(\b|\/|\?)/i.test(rawUrl) || /[?&]format=csv\b/i.test(rawUrl));
    const shouldAutoAudit = !isSkipped && (MUTATING_METHODS.has(method) || isExportRead);

    return new Observable((subscriber) => {
      requestAuditStorage.run(store, () => {
        next
          .handle()
          .pipe(
            concatMap(async (responseBody) => {
              if (!shouldAutoAudit || store.auditRecordedCount > 0) return responseBody;
              const targetBusinessId = extractTargetBusinessId(req, responseBody);
              if (!targetBusinessId) return responseBody;
              // Database row triggers already commit write events atomically.
              // Await a durable event for accepted in-memory actions and exports
              // that have no database row mutation of their own.
              if (await this.audit.hasRequestEvent(targetBusinessId, store.requestId)) return responseBody;

              const { action, entityType } = inferActionAndEntity(method, rawUrl);
              const recordId = extractRecordId(req, responseBody);
              const bodyObj =
                req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)
                  ? (req.body as Record<string, unknown>)
                  : undefined;

              await this.audit
                .record({
                  businessId: targetBusinessId,
                  actorId: store.actorId,
                  actorRole: store.actorRole,
                  sourcePanel: store.sourcePanel,
                  action,
                  entityType,
                  recordId,
                  outcome: 'SUCCESS',
                  after: bodyObj ?? { method, path: rawUrl.split('?')[0] },
                  idempotencyKey: store.idempotencyKey,
                  ipAddress: store.ipAddress,
                  requestId: store.requestId,
                });
              return responseBody;
            }),
            catchError((err) => {
              if (!isSkipped && MUTATING_METHODS.has(method) && store.actorId) {
                const targetBusinessId = extractTargetBusinessId(req);
                const status = Number(err?.status ?? err?.statusCode ?? 500);
                if (targetBusinessId && status !== 401) {
                  const { action, entityType } = inferActionAndEntity(method, rawUrl);
                  const recordId = extractRecordId(req);
                  const outcome = status === 403 ? 'DENIED' : 'FAILURE';
                  return from(this.audit
                    .record({
                      businessId: targetBusinessId,
                      actorId: store.actorId,
                      actorRole: store.actorRole,
                      sourcePanel: store.sourcePanel,
                      action,
                      entityType,
                      recordId,
                      outcome,
                      after: {
                        errorCode: err?.code ?? err?.response?.code ?? `HTTP_${status}`,
                        message: 'Operation failed',
                      },
                      ipAddress: store.ipAddress,
                      requestId: store.requestId,
                    })
                    .catch(() => {})).pipe(concatMap(() => throwError(() => err)));
                }
              }
              return throwError(() => err);
            }),
          )
          .subscribe(subscriber);
      });
    });
  }
}
