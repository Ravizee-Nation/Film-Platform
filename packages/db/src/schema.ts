// Drizzle table definitions (ADR 0004: uuid v7 ids made by the API, created_at and
// updated_at on every table, snake_case names).
import { index, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

/**
 * Every agency staff action and every refused admin request. Append-only: the
 * database rejects UPDATE, DELETE and TRUNCATE (trigger in migration 0001), so not
 * even the API can rewrite history. `updated_at` exists for ADR 0004 and never changes.
 */
export const auditLog = pgTable(
  'audit_log',
  {
    id: uuid().primaryKey(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    actorId: text().notNull(),
    actorName: text().notNull(),
    actorRole: text().notNull(),
    action: text().notNull(),
    targetType: text(),
    targetId: text(),
    targetLabel: text(),
    reason: text(),
    outcome: text({ enum: ['allowed', 'denied'] }).notNull(),
    requestId: text().notNull(),
    details: jsonb().$type<Record<string, string>>(),
  },
  (table) => [index('audit_log_actor_id_idx').on(table.actorId, table.id)],
);
