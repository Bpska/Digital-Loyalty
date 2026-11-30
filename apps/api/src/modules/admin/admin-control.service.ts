import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  createHash,
  randomBytes,
  randomUUID,
  timingSafeEqual,
} from 'node:crypto';
import { PlatformRole, Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { HealthService } from '../health/health.service';
import type { CreateAgentDto, UpdateAccessDto } from './admin-control.dto';

export const keyAction = 'ADMIN_AGENT_KEY_CREATED';
export const revokeAction = 'ADMIN_AGENT_KEY_REVOKED';
export const callAction = 'ADMIN_AGENT_CALL';
const object = (value: Prisma.JsonValue | null): Record<string, any> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value : {};

@Injectable()
export class AdminControlService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly health: HealthService
  ) {}

  async overview() {
    const [health, agents, adminCount, sessionCount] = await Promise.all([
      this.health.readiness(),
      this.agents(),
      this.prisma.user.count({
        where: { platformRole: 'SUPER_ADMIN', isActive: true, deletedAt: null },
      }),
      this.prisma.authSession.count({
        where: {
          revokedAt: null,
          expiresAt: { gt: new Date() },
          user: {
            platformRole: 'SUPER_ADMIN',
            isActive: true,
            deletedAt: null,
          },
        },
      }),
    ]);
    return {
      health,
      checkedAt: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      adminCount,
      sessionCount,
      mcp: {
        endpoint: '/api/v1/mcp',
        transport: 'Streamable HTTP / stdio bridge',
        enabledAgents: agents.items.filter((a) => a.status === 'active').length,
        lastActivityAt: agents.activity[0]?.createdAt || null,
      },
    };
  }

  async access(search = '') {
    return {
      roles: [
        {
          id: 'SUPER_ADMIN',
          name: 'Super administrator',
          description:
            'All master panel modules, role management and agent credentials.',
        },
        {
          id: 'SUPPORT',
          name: 'Support',
          description: 'Account identity only. No access to the master panel.',
        },
        {
          id: 'NONE',
          name: 'Standard account',
          description:
            'Customer and assigned business permissions. No platform administration.',
        },
      ],
      items: await this.prisma.user.findMany({
        where: {
          deletedAt: null,
          ...(search.trim()
            ? {
                OR: [
                  {
                    name: {
                      contains: search.trim(),
                      mode: 'insensitive' as const,
                    },
                  },
                  {
                    email: {
                      contains: search.trim(),
                      mode: 'insensitive' as const,
                    },
                  },
                ],
              }
            : {
                platformRole: {
                  in: [PlatformRole.SUPER_ADMIN, PlatformRole.SUPPORT],
                },
              }),
        },
        select: {
          id: true,
          name: true,
          email: true,
          platformRole: true,
          isActive: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
    };
  }

  async updateAccess(actorId: string, userId: string, dto: UpdateAccessDto) {
    if (
      actorId === userId &&
      (dto.role !== 'SUPER_ADMIN' || dto.isActive === false)
    )
      throw new ForbiddenException(
        'You cannot remove your own administrator access'
      );
    return this.prisma.$transaction(
      async (tx) => {
        const user = await tx.user.findFirst({
          where: { id: userId, deletedAt: null },
        });
        if (!user) throw new NotFoundException('Account not found');
        if (
          user.platformRole === 'SUPER_ADMIN' &&
          user.isActive &&
          (dto.role !== 'SUPER_ADMIN' || dto.isActive === false)
        ) {
          const count = await tx.user.count({
            where: {
              platformRole: 'SUPER_ADMIN',
              isActive: true,
              deletedAt: null,
            },
          });
          if (count <= 1)
            throw new ForbiddenException(
              'The last active super administrator must be retained'
            );
        }
        const isActive = dto.isActive ?? user.isActive;
        const updated = await tx.user.update({
          where: { id: userId },
          data: { platformRole: dto.role, isActive },
          select: {
            id: true,
            name: true,
            email: true,
            platformRole: true,
            isActive: true,
          },
        });
        if (user.platformRole !== dto.role || !isActive)
          await tx.authSession.updateMany({
            where: { userId, revokedAt: null },
            data: {
              revokedAt: new Date(),
              revokeReason: 'Administrator access changed',
            },
          });
        await tx.auditLog.create({
          data: {
            id: randomUUID(),
            actorId,
            action: 'ADMIN_ACCESS_UPDATED',
            entityType: 'User',
            entityId: userId,
            before: { role: user.platformRole, isActive: user.isActive },
            after: { role: dto.role, isActive, reason: dto.reason },
            requestId: randomUUID(),
          },
        });
        return updated;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
  }

  async updateStatus(
    actorId: string,
    userId: string,
    isActive: boolean,
    reason: string
  ) {
    if (typeof isActive !== 'boolean' || reason.trim().length < 5)
      throw new BadRequestException(
        'A valid account status and reason are required'
      );
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { platformRole: true },
    });
    if (!user) throw new NotFoundException('Account not found');
    return this.updateAccess(actorId, userId, {
      role: user.platformRole,
      isActive,
      reason,
    });
  }

  async createAgent(actorId: string, dto: CreateAgentDto) {
    const id = randomUUID();
    const secret = randomBytes(32).toString('base64url');
    const token = `hl_agent_${id}.${secret}`;
    const expiresAt = new Date(
      Date.now() + dto.expiresInDays * 86400000
    ).toISOString();
    await this.prisma.auditLog.create({
      data: {
        id,
        actorId,
        action: keyAction,
        entityType: 'AgentCredential',
        entityId: id,
        requestId: randomUUID(),
        after: {
          name: dto.name.trim(),
          scopes: dto.scopes,
          expiresAt,
          tokenHash: createHash('sha256').update(token).digest('hex'),
        },
      },
    });
    return { id, token, name: dto.name.trim(), scopes: dto.scopes, expiresAt };
  }

  async agents() {
    const [keys, activity] = await Promise.all([
      this.prisma.auditLog.findMany({
        where: { action: keyAction },
        orderBy: { createdAt: 'desc' },
        take: 200,
      }),
      this.prisma.auditLog.findMany({
        where: { action: callAction },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
    ]);
    const ids = keys.map((key) => key.id);
    const [revoked, lastUsed, owners] = await Promise.all([
      this.prisma.auditLog.findMany({
        where: { action: revokeAction, entityId: { in: ids } },
        select: { entityId: true },
      }),
      this.prisma.auditLog.groupBy({
        by: ['entityId'],
        where: { action: callAction, entityId: { in: ids } },
        _max: { createdAt: true },
      }),
      this.prisma.user.findMany({
        where: {
          id: { in: keys.flatMap((key) => (key.actorId ? [key.actorId] : [])) },
          platformRole: 'SUPER_ADMIN',
          isActive: true,
          deletedAt: null,
        },
        select: { id: true },
      }),
    ]);
    const revokedIds = new Set(revoked.map((key) => key.entityId));
    return {
      items: keys.map((key) => {
        const data = object(key.after);
        return {
          id: key.id,
          name: data.name,
          scopes: data.scopes,
          expiresAt: data.expiresAt,
          createdAt: key.createdAt,
          lastUsedAt:
            lastUsed.find((item) => item.entityId === key.id)?._max.createdAt ||
            null,
          status: revokedIds.has(key.id)
            ? 'revoked'
            : !owners.some((owner) => owner.id === key.actorId)
              ? 'owner disabled'
              : new Date(data.expiresAt).getTime() <= Date.now()
                ? 'expired'
                : 'active',
        };
      }),
      activity: activity.map((item) => ({
        id: item.id,
        agentId: item.entityId,
        createdAt: item.createdAt,
        ...object(item.after),
      })),
    };
  }

  async revokeAgent(actorId: string, id: string, reason: string) {
    if (
      !(await this.prisma.auditLog.findFirst({
        where: { id, action: keyAction },
      }))
    )
      throw new NotFoundException('Agent credential not found');
    await this.prisma.auditLog.create({
      data: {
        id: randomUUID(),
        actorId,
        action: revokeAction,
        entityType: 'AgentCredential',
        entityId: id,
        after: { reason },
        requestId: randomUUID(),
      },
    });
    return { revoked: true };
  }

  async authenticateAgent(token: string) {
    const match = /^hl_agent_([0-9a-f-]{36})\.[A-Za-z0-9_-]{43}$/.exec(token);
    if (!match) throw new UnauthorizedException('Invalid agent credential');
    const key = await this.prisma.auditLog.findFirst({
      where: { id: match[1]!, action: keyAction },
    });
    const data = object(key?.after ?? null);
    const actual = createHash('sha256').update(token).digest();
    const expected = Buffer.from(String(data.tokenHash || ''), 'hex');
    if (
      !key ||
      actual.length !== expected.length ||
      !timingSafeEqual(actual, expected) ||
      !Number.isFinite(new Date(data.expiresAt).getTime()) ||
      new Date(data.expiresAt).getTime() <= Date.now()
    )
      throw new UnauthorizedException('Agent credential is invalid or expired');
    const [revoked, owner] = await Promise.all([
      this.prisma.auditLog.findFirst({
        where: { action: revokeAction, entityId: key.id },
        select: { id: true },
      }),
      this.prisma.user.findFirst({
        where: {
          id: key.actorId!,
          platformRole: 'SUPER_ADMIN',
          isActive: true,
          deletedAt: null,
        },
        select: { id: true },
      }),
    ]);
    if (revoked || !owner)
      throw new UnauthorizedException('Agent access has been revoked');
    return {
      id: key.id,
      ownerId: owner.id,
      name: String(data.name),
      scopes: data.scopes as string[],
    };
  }

  async recordCall(
    agent: { id: string; ownerId: string },
    method: string,
    tool: string | null,
    success: boolean
  ) {
    await this.prisma.auditLog.create({
      data: {
        id: randomUUID(),
        actorId: agent.ownerId,
        action: callAction,
        entityType: 'AgentCredential',
        entityId: agent.id,
        after: { method, tool, success },
        requestId: randomUUID(),
      },
    });
  }
}
