import {
  AdminControlService,
  keyAction,
  revokeAction,
} from './admin-control.service';
import { AdminMcpController } from './admin-mcp.controller';

describe('Master panel agent and role controls', () => {
  let records: any[];
  let prisma: any;
  let service: AdminControlService;
  beforeEach(() => {
    records = [];
    prisma = {
      auditLog: {
        create: jest.fn(async ({ data }) => {
          records.push({ ...data, createdAt: new Date() });
          return data;
        }),
        findFirst: jest.fn(
          async ({ where }) =>
            records.find(
              (r) =>
                (!where.id || r.id === where.id) &&
                r.action === where.action &&
                (!where.entityId || r.entityId === where.entityId)
            ) || null
        ),
      },
      user: { findFirst: jest.fn().mockResolvedValue({ id: 'admin-id' }) },
    };
    service = new AdminControlService(prisma, { readiness: jest.fn() } as any);
  });
  it('stores only a hash, authenticates a new credential and denies a revoked credential', async () => {
    const created = await service.createAgent('admin-id', {
      name: 'Operations',
      scopes: ['stats:read'],
      expiresInDays: 1,
    });
    expect(records[0].action).toBe(keyAction);
    expect(JSON.stringify(records[0])).not.toContain(created.token);
    expect((await service.authenticateAgent(created.token)).scopes).toEqual([
      'stats:read',
    ]);
    await service.revokeAgent('admin-id', created.id, 'Integration retired');
    expect(records[1].action).toBe(revokeAction);
    await expect(service.authenticateAgent(created.token)).rejects.toThrow(
      'revoked'
    );
  });
  it('denies expired credentials and credentials owned by a demoted administrator', async () => {
    const created = await service.createAgent('admin-id', {
      name: 'Operations',
      scopes: ['stats:read'],
      expiresInDays: 1,
    });
    prisma.user.findFirst.mockResolvedValue(null);
    await expect(service.authenticateAgent(created.token)).rejects.toThrow(
      'revoked'
    );
    records[0].after.expiresAt = '2020-01-01';
    await expect(service.authenticateAgent(created.token)).rejects.toThrow(
      'expired'
    );
  });
  it('protects the current administrator from self-demotion', async () => {
    await expect(
      service.updateAccess('admin-id', 'admin-id', {
        role: 'NONE',
        reason: 'Change access',
      })
    ).rejects.toThrow('own administrator');
  });
  it('protects the last administrator and revokes sessions for a real role change', async () => {
    const tx = {
      user: {
        findFirst: jest
          .fn()
          .mockResolvedValue({
            id: 'target',
            platformRole: 'SUPER_ADMIN',
            isActive: true,
          }),
        count: jest.fn().mockResolvedValue(1),
        update: jest
          .fn()
          .mockResolvedValue({ id: 'target', platformRole: 'SUPPORT' }),
      },
      authSession: { updateMany: jest.fn() },
      auditLog: { create: jest.fn() },
    };
    prisma.$transaction = (operation: any) => operation(tx);
    await expect(
      service.updateAccess('admin-id', 'target', {
        role: 'SUPPORT',
        reason: 'Support rotation',
      })
    ).rejects.toThrow('last active');
    tx.user.count.mockResolvedValue(2);
    await service.updateAccess('admin-id', 'target', {
      role: 'SUPPORT',
      reason: 'Support rotation',
    });
    expect(tx.authSession.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 'target', revokedAt: null } })
    );
    expect(tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        actorId: 'admin-id',
        action: 'ADMIN_ACCESS_UPDATED',
      }),
    });
  });
});

describe('MCP protocol and scopes', () => {
  let controller: AdminMcpController;
  let control: any;
  let admin: any;
  let reply: any;
  const request: any = { headers: { authorization: 'Bearer test' } };
  beforeEach(() => {
    control = {
      authenticateAgent: jest
        .fn()
        .mockResolvedValue({
          id: 'key',
          ownerId: 'admin',
          scopes: ['stats:read'],
        }),
      recordCall: jest.fn(),
    };
    admin = { getStats: jest.fn().mockResolvedValue({ totalBusinesses: 4 }) };
    reply = {
      code: jest.fn().mockReturnThis(),
      send: jest.fn((value) => value),
    };
    controller = new AdminMcpController(control, admin, {
      readiness: jest.fn(),
    } as any);
  });
  it('negotiates initialization and lists only allowed tools', async () => {
    const init: any = await controller.rpc(
      request,
      {
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: { protocolVersion: '2025-11-25' },
      },
      reply
    );
    expect(init.result.serverInfo.name).toBe('heylane-master-panel');
    const list: any = await controller.rpc(
      request,
      { jsonrpc: '2.0', id: 2, method: 'tools/list' },
      reply
    );
    expect(list.result.tools.map((tool: any) => tool.name)).toEqual([
      'heylane_stats',
    ]);
  });
  it('executes allowed tools, records activity, and refuses unauthorized tools', async () => {
    const response: any = await controller.rpc(
      request,
      {
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: { name: 'heylane_stats', arguments: {} },
      },
      reply
    );
    expect(JSON.parse(response.result.content[0].text)).toEqual({
      totalBusinesses: 4,
    });
    expect(control.recordCall).toHaveBeenCalledWith(
      expect.anything(),
      'tools/call',
      'heylane_stats',
      true
    );
    const denied: any = await controller.rpc(
      request,
      {
        jsonrpc: '2.0',
        id: 4,
        method: 'tools/call',
        params: { name: 'heylane_users', arguments: {} },
      },
      reply
    );
    expect(denied.error.message).toContain('does not allow');
  });
  it('rejects cross-origin requests before credential authentication', async () => {
    await expect(
      controller.rpc(
        { headers: { origin: 'https://untrusted.example' } } as any,
        {},
        reply
      )
    ).rejects.toThrow('Origin');
    expect(control.authenticateAgent).not.toHaveBeenCalled();
  });
  it('accepts notifications with HTTP 202 and rejects invalid input', async () => {
    await controller.rpc(
      request,
      { jsonrpc: '2.0', method: 'notifications/initialized' },
      reply
    );
    expect(reply.code).toHaveBeenCalledWith(202);
    const invalid: any = await controller.rpc(
      request,
      { method: 'tools/list' },
      reply
    );
    expect(invalid.error.code).toBe(-32600);
  });
});
