import { AuditService } from './audit.service';
import { computeChangedFields, sanitizeAuditValue } from './audit-sanitizer';
import { allocateBusinessCode, isValidBusinessCode } from '../utils/business-code';

describe('9-digit Business ID allocator & Audit subsystem', () => {
  it('validates exact 9-digit Business IDs in 100000000..999999999', () => {
    expect(isValidBusinessCode('482731650')).toBe(true);
    expect(isValidBusinessCode('100000000')).toBe(true);
    expect(isValidBusinessCode('999999999')).toBe(true);
    expect(isValidBusinessCode('082731650')).toBe(false);
    expect(isValidBusinessCode('48273165')).toBe(false);
    expect(isValidBusinessCode('4827316501')).toBe(false);
    expect(isValidBusinessCode('48273a650')).toBe(false);
  });

  it('allocates unique 9-digit codes safely under collisions and retries idempotently for the same businessId', async () => {
    const ledger = new Map<string, string>(); // code -> businessId
    const byBiz = new Map<string, string>(); // businessId -> code
    let collisionInjected = false;

    const fakeDb = {
      $queryRaw: jest.fn(async (strings: TemplateStringsArray, ...values: unknown[]) => {
        const sql = strings.join(' ');
        if (sql.includes('WHERE "business_id" =')) {
          const bizId = String(values[0]);
          const found = byBiz.get(bizId);
          return found ? [{ business_code: found }] : [];
        }
        if (sql.includes('INSERT INTO "allocated_business_codes"')) {
          const code = String(values[0]);
          const bizId = String(values[1]);
          if (!collisionInjected) {
            collisionInjected = true;
            return []; // simulate simultaneous collision on first attempt
          }
          if (ledger.has(code) || byBiz.has(bizId)) {
            return [];
          }
          ledger.set(code, bizId);
          byBiz.set(bizId, code);
          return [{ business_code: code }];
        }
        return [];
      }),
    };

    const bizIds = Array.from({ length: 10 }, (_, idx) => `00000000-0000-4000-8000-${String(idx + 1).padStart(12, '0')}`);
    const allocated = await Promise.all(bizIds.map((id) => allocateBusinessCode(fakeDb as any, id)));

    expect(new Set(allocated).size).toBe(10);
    for (const code of allocated) {
      expect(isValidBusinessCode(code)).toBe(true);
    }

    // Retry for an existing businessId returns its permanent code without issuing a second one
    const reallocated = await allocateBusinessCode(fakeDb as any, bizIds[0]!);
    expect(reallocated).toBe(allocated[0]);
    expect(ledger.size).toBe(10);
  });

  it('redacts passwords, OTPs, tokens, secrets, and raw base64 documents while computing changedFields', () => {
    const sanitized = sanitizeAuditValue({
      name: 'Sunrise Enterprises',
      password: 'SuperSecretPassword!',
      otp: '123456',
      refreshToken: 'tok_abc',
      bannerImage: 'data:image/png;base64,' + 'A'.repeat(600),
      logo: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==',
    }) as Record<string, unknown>;

    expect(sanitized.name).toBe('Sunrise Enterprises');
    expect(sanitized.password).toBe('[REDACTED]');
    expect(sanitized.otp).toBe('[REDACTED]');
    expect(sanitized.refreshToken).toBe('[REDACTED]');
    expect(sanitized.bannerImage).toBe('[DOCUMENT_CONTENT_OMITTED]');
    expect(sanitized.logo).toBe('[MEDIA_OR_DOCUMENT_OMITTED]');

    const changed = computeChangedFields(
      { name: 'Old Name', city: 'Bhubaneswar', updatedAt: '2026-01-01' },
      { name: 'Sunrise Enterprises', city: 'Bhubaneswar', updatedAt: '2026-01-02' },
    );
    expect(changed).toEqual(['name']);
  });

  it('deduplicates idempotent sync replays in AuditService.record', async () => {
    const created: unknown[] = [];
    const mockPrisma = {
      business: {
        findUnique: jest.fn().mockResolvedValue({ businessCode: '482731650' }),
      },
      auditLog: {
        findFirst: jest
          .fn()
          .mockResolvedValueOnce(null)
          .mockResolvedValueOnce({ id: 'existing-audit-id' }),
        createMany: jest.fn(async ({ data }) => {
          created.push(data);
          return data;
        }),
      },
      $executeRaw: jest.fn(),
    };

    const service = new AuditService(mockPrisma as any);
    const bizId = '01a213f9-3019-7250-ab7a-6a8a60ca3380';
    const actorId = 'a0000000-0000-4000-8000-000000000001';

    await service.record({
      businessId: bizId,
      actorId,
      actorRole: 'OWNER',
      sourcePanel: 'OFFLINE_SYNC',
      action: 'SALE_FINALIZED',
      entityType: 'SalesDocument',
      recordId: '01a213f9-3019-7250-ab7a-6a8a60ca3399',
      idempotencyKey: 'sync-op-001',
      after: { grandTotal: '250.00' },
    });

    // Replay same sync operation ID -> must not create a second audit record
    await service.record({
      businessId: bizId,
      actorId,
      actorRole: 'OWNER',
      sourcePanel: 'OFFLINE_SYNC',
      action: 'SALE_FINALIZED',
      entityType: 'SalesDocument',
      recordId: '01a213f9-3019-7250-ab7a-6a8a60ca3399',
      idempotencyKey: 'sync-op-001',
      after: { grandTotal: '250.00' },
    });

    expect(created).toHaveLength(1);
    expect((created[0] as any).businessCode).toBe('482731650');
    expect((created[0] as any).sourcePanel).toBe('OFFLINE_SYNC');
  });
});
