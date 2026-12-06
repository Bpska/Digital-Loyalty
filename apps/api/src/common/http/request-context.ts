import type { FastifyRequest } from 'fastify';

export interface AuthPrincipal {
  userId: string;
  sessionId: string;
  businessId?: string;
  membershipRole?: string;
  platformRole: string;
  platformStaffRole?: string;
  platformPermissions?: string[];
}

export interface RequestContext {
  requestId: string;
  principal?: AuthPrincipal;
}

export type ContextualRequest = FastifyRequest & { context: RequestContext };
