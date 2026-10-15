import type { FastifyRequest } from 'fastify';
import { v7 as uuidv7 } from 'uuid';
import type { ContextualRequest } from './request-context';

export async function attachRequestContext(request: FastifyRequest): Promise<void> {
  const requestIdHeader = request.headers['x-request-id'];
  const requestId = typeof requestIdHeader === 'string' && requestIdHeader.length <= 100
    ? requestIdHeader
    : uuidv7();
  (request as ContextualRequest).context = { requestId };
}
