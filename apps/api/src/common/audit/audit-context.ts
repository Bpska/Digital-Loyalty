import { AsyncLocalStorage } from 'node:async_hooks';
import { isIP } from 'node:net';

export type AuditSourcePanel =
  | 'BUSINESS_PANEL'
  | 'MASTER_PANEL'
  | 'MOBILE_APP'
  | 'OFFLINE_SYNC'
  | 'SYSTEM';

export type AuditOutcome = 'SUCCESS' | 'FAILURE' | 'DENIED';

export interface RequestAuditStore {
  requestId: string;
  actorId?: string | undefined;
  actorRole?: string | undefined;
  businessId?: string | undefined;
  ipAddress?: string | undefined;
  sourcePanel: AuditSourcePanel;
  idempotencyKey?: string | undefined;
  method?: string | undefined;
  url?: string | undefined;
  auditRecordedCount: number;
}

export const requestAuditStorage = new AsyncLocalStorage<RequestAuditStore>();

export function getAuditContext(): RequestAuditStore | undefined {
  return requestAuditStorage.getStore();
}

export function normalizeAuditIp(rawIp: string | undefined | null): string | null {
  if (!rawIp) return null;
  const first = rawIp.split(',')[0]?.trim() || '';
  if (!first) return null;
  if (isIP(first)) return first;
  // Strip IPv4 port if present (e.g. "127.0.0.1:54321")
  const ipv4Match = first.match(/^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/);
  if (ipv4Match?.[1] && isIP(ipv4Match[1])) {
    return ipv4Match[1];
  }
  return null;
}

export function deriveSourcePanel(params: {
  url?: string | undefined;
  platformRole?: string | undefined;
  idempotencyKey?: string | undefined;
  userAgent?: string | undefined;
  clientPlatform?: string | undefined;
}): AuditSourcePanel {
  const url = params.url || '';
  if (url.startsWith('/api/v1/admin') || url.startsWith('/api/v1/super-admin')) {
    return 'MASTER_PANEL';
  }
  if (url.includes('/offline/sync') || (params.idempotencyKey && (url.includes('/sync') || url.includes('/sales') || url.includes('/pos')))) {
    return 'OFFLINE_SYNC';
  }
  const plat = (params.clientPlatform || '').toUpperCase();
  const ua = (params.userAgent || '').toLowerCase();
  if (plat === 'ANDROID' || plat === 'IOS' || ua.includes('dart') || ua.includes('okhttp')) {
    return 'MOBILE_APP';
  }
  return 'BUSINESS_PANEL';
}
