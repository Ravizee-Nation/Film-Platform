import type { AuditStore } from '@film/db';
import { buildError } from '@film/domain';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { recordAudit, type AuditEvent } from './audit';

/**
 * Writes the audit record, then applies the change. If the record cannot be stored the
 * change is not applied and the caller is told nothing was saved.
 */
export function auditedWith(store: AuditStore) {
  return async function audited<T>(
    request: FastifyRequest,
    reply: FastifyReply,
    event: Omit<AuditEvent, 'outcome'>,
    apply: () => T,
  ) {
    try {
      await recordAudit(store, request, request.staff!, { ...event, outcome: 'allowed' });
    } catch (error) {
      request.log.error({ err: error }, 'audit write failed; decision not applied');
      return reply
        .code(503)
        .send(
          buildError('SERVICE_UNAVAILABLE', 'The decision was not saved. Try again.', request.id),
        );
    }
    return apply();
  };
}
