// Slice 3: admin decisions are written to the real PostgreSQL audit log.
import { createAuditStore, createDatabase } from '@film/db';
import { createTestDatabase, testAdminUrl } from '@film/db/testing';
import { auditResponseSchema } from '@film/domain';
import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PREVIEW_ROLE_HEADER } from '../src/admin/preview';
import { createTestApp } from './helpers';

describe('admin audit against a real Postgres', () => {
  let database: { url: string; drop: () => Promise<void> };
  let handle: ReturnType<typeof createDatabase>;
  let sql: postgres.Sql;

  beforeAll(async () => {
    database = await createTestDatabase(testAdminUrl());
    handle = createDatabase(database.url, { max: 2 });
    sql = postgres(database.url, { max: 1, onnotice: () => {} });
  });
  afterAll(async () => {
    await sql?.end();
    await handle?.close();
    await database?.drop();
  });

  it('a decision and a refused attempt are stored, read back through the API, and cannot be altered', async () => {
    const app = await createTestApp({
      database: { ping: handle.ping, close: async () => {} },
      audit: createAuditStore(handle.db),
    });
    try {
      const decision = await app.inject({
        method: 'POST',
        url: '/admin/v1/verification-cases/vc-ridgeway/decision',
        headers: { [PREVIEW_ROLE_HEADER]: 'verification_officer' },
        payload: { decision: 'approve', reason: 'Company record and domain verified.' },
      });
      expect(decision.statusCode).toBe(200);
      const refused = await app.inject({
        method: 'GET',
        url: '/admin/v1/verification-cases',
        headers: { [PREVIEW_ROLE_HEADER]: 'editor' },
      });
      expect(refused.statusCode).toBe(403);

      const rows = await sql<
        { action: string; outcome: string; actor_role: string; reason: string | null; id: string }[]
      >`
        select action, outcome, actor_role, reason, id::text as id from audit_log order by id`;
      expect(rows.map((row) => [row.action, row.outcome, row.actor_role])).toEqual([
        ['verification.decide', 'allowed', 'verification_officer'],
        ['access.denied', 'denied', 'editor'],
      ]);
      expect(rows[0]!.reason).toBe('Company record and domain verified.');
      for (const row of rows) expect(row.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7/);

      const log = await app.inject({
        method: 'GET',
        url: '/admin/v1/audit-log',
        headers: { [PREVIEW_ROLE_HEADER]: 'owner' },
      });
      const parsed = auditResponseSchema.parse(log.json());
      expect(parsed.items.map((item) => item.action)).toEqual([
        'access.denied',
        'verification.decide',
      ]);

      await expect(
        sql`update audit_log set outcome = 'allowed' where action = 'access.denied'`,
      ).rejects.toThrow(/append-only/);
      await expect(sql`delete from audit_log`).rejects.toThrow(/append-only/);
    } finally {
      await app.close();
    }
  });
});
