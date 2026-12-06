import { Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { getAuditContext, normalizeAuditIp, requestAuditStorage } from '../common/audit/audit-context';

// Transaction-local settings cannot leak between pooled connections. Values come
// from the authenticated request context, never from a request body.
export function auditContextQuery(client: Pick<Prisma.TransactionClient, '$executeRaw'>) {
  const ctx = getAuditContext();
  return client.$executeRaw`SELECT set_config('app.audit_context', ${JSON.stringify({
    actorId: ctx?.actorId, actorRole: ctx?.actorRole,
    sourcePanel: ctx?.sourcePanel ?? 'SYSTEM', requestId:
      ctx?.requestId && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(ctx.requestId)
        ? ctx.requestId : randomUUID(),
    ipAddress: normalizeAuditIp(ctx?.ipAddress),
  })}, true)`;
}

const writes = new Set(['create', 'createMany', 'createManyAndReturn', 'update',
  'updateMany', 'updateManyAndReturn', 'upsert', 'delete', 'deleteMany']);

/** Preserve Prisma's lazy promises (including batch transactions) while giving
 * standalone writes the same transaction-local context as interactive writes. */
export function auditedClient<T extends Prisma.TransactionClient>(client: T): T {
  const delegates = new Map<PropertyKey, unknown>();
  const root = client as any;
  const wrap = (lazy: any, work: (tx: Prisma.TransactionClient) => unknown) => {
    const context = getAuditContext();
    let executed: Promise<unknown> | undefined;
    const run = () => root.$transaction(async (tx: Prisma.TransactionClient) => {
      await auditContextQuery(tx);
      return work(tx);
    });
    const execute = () => executed ??= context ? requestAuditStorage.run(context, run) : run();
    return new Proxy(lazy, {
      get(promise, prop) {
        if (prop === 'then' || prop === 'catch' || prop === 'finally') {
          return (...callbacks: any[]) => (execute() as any)[prop](...callbacks);
        }
        const member = Reflect.get(promise, prop);
        return typeof member === 'function' ? member.bind(promise) : member;
      },
    });
  };
  return new Proxy(client, {
    get(target, key) {
      if (key === '$transaction') return (work: any, options: any) => {
        if (Array.isArray(work)) {
          return root.$transaction([auditContextQuery(root), ...work], options)
            .then((results: unknown[]) => results.slice(1));
        }
        return root.$transaction(async (tx: Prisma.TransactionClient) => {
          await auditContextQuery(tx);
          return work(tx);
        }, options);
      };
      if (['$queryRaw', '$queryRawUnsafe', '$executeRaw', '$executeRawUnsafe'].includes(String(key))) {
        return (...args: any[]) => wrap(root[key](...args), (tx: any) => tx[key](...args));
      }
      const value: any = Reflect.get(target, key);
      if (typeof key !== 'string' || key.startsWith('$') || !value ||
          typeof value !== 'object' || typeof value.create !== 'function') {
        return typeof value === 'function' ? value.bind(target) : value;
      }
      if (!delegates.has(key)) delegates.set(key, new Proxy(value, {
        get(delegate, operation) {
          const method: any = Reflect.get(delegate, operation);
          if (!writes.has(String(operation))) return typeof method === 'function' ? method.bind(delegate) : method;
          return (args: unknown) => wrap(method.call(delegate, args), (tx: any) => tx[key][operation](args));
        },
      }));
      return delegates.get(key);
    },
  });
}
