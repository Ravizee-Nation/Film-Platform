import type { AuditRecord, AuditStore } from '@film/db';
import type { StaffIdentity } from '@film/domain';
import type { FastifyRequest } from 'fastify';
import { v7 as uuidv7 } from 'uuid';

export type AuditEvent = Pick<AuditRecord, 'action' | 'target' | 'reason' | 'outcome' | 'details'>;

/** Writes one audit record for a staff action. Throws if the record cannot be stored. */
export async function recordAudit(
  store: AuditStore,
  request: FastifyRequest,
  staff: StaffIdentity,
  event: AuditEvent,
): Promise<void> {
  await store.append({
    id: uuidv7(),
    actor: { id: staff.id, name: staff.name, role: staff.role },
    requestId: request.id,
    ...event,
  });
}

/** For unit tests and local runs without a database. Not for any deployed environment. */
export function createMemoryAuditStore(): AuditStore & { records: AuditRecord[] } {
  const records: AuditRecord[] = [];
  return {
    records,
    async append(record) {
      if (records.some((existing) => existing.id === record.id))
        throw new Error('duplicate audit id');
      records.push({ ...record, at: new Date() });
    },
    async list({ actorId, before, limit }) {
      return [...records]
        .sort((a, b) => (a.id < b.id ? 1 : -1))
        .filter(
          (record) => (!actorId || record.actor.id === actorId) && (!before || record.id < before),
        )
        .slice(0, limit);
    },
  };
}
