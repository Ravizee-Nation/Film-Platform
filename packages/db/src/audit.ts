import { and, desc, eq, lt } from 'drizzle-orm';
import type { Database } from './client';
import { auditLog } from './schema';

export interface AuditRecord {
  id: string;
  at: Date;
  actor: { id: string; name: string; role: string };
  action: string;
  target?: { type: string; id: string; label: string };
  reason?: string;
  outcome: 'allowed' | 'denied';
  requestId: string;
  details?: Record<string, string>;
}

export interface AuditStore {
  append(record: Omit<AuditRecord, 'at'>): Promise<void>;
  /** Newest first. `before` is the id of the last record of the previous page. */
  list(query: { actorId?: string; before?: string; limit: number }): Promise<AuditRecord[]>;
}

/** The PostgreSQL audit log. There is deliberately no update or delete. */
export function createAuditStore(db: Database): AuditStore {
  return {
    async append(record) {
      await db.insert(auditLog).values({
        id: record.id,
        actorId: record.actor.id,
        actorName: record.actor.name,
        actorRole: record.actor.role,
        action: record.action,
        targetType: record.target?.type,
        targetId: record.target?.id,
        targetLabel: record.target?.label,
        reason: record.reason,
        outcome: record.outcome,
        requestId: record.requestId,
        details: record.details,
      });
    },
    async list({ actorId, before, limit }) {
      const rows = await db
        .select()
        .from(auditLog)
        .where(
          and(
            actorId ? eq(auditLog.actorId, actorId) : undefined,
            before ? lt(auditLog.id, before) : undefined,
          ),
        )
        // ids are UUID v7, so id order is time order.
        .orderBy(desc(auditLog.id))
        .limit(limit);
      return rows.map((row) => ({
        id: row.id,
        at: row.createdAt,
        actor: { id: row.actorId, name: row.actorName, role: row.actorRole },
        action: row.action,
        ...(row.targetType && row.targetId
          ? { target: { type: row.targetType, id: row.targetId, label: row.targetLabel ?? '' } }
          : {}),
        ...(row.reason ? { reason: row.reason } : {}),
        outcome: row.outcome,
        requestId: row.requestId,
        ...(row.details ? { details: row.details } : {}),
      }));
    },
  };
}
