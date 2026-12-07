import type { StaffPanelAccess } from '../../modules/staff-panels/staff-panel-access';
import type { FastifyRequest } from 'fastify';

export interface AuthPrincipal {
  userId: string;
  sessionId: string;
  businessId?: string;
  membershipRole?: string;
  platformRole: string;
  platformStaffRole?: string;
  platformPermissions?: string[];
  staffPanel?: StaffPanelAccess;
}

export interface RequestContext {
  requestId: string;
  principal?: AuthPrincipal;
}

export type ContextualRequest = FastifyRequest & { context: RequestContext };
