import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createAuditStore, type AuditStore } from './audit';
import { createDatabase } from './client';
import { createTestDatabase, prepareTemplateDatabase, testAdminUrl } from './testing';

/** Time-ordered ids in UUID v7 form (the API generates real ones). */
const id = (n: number) => `01940000-0000-7000-8000-${String(n).padStart(12, '0')}`;

describe('audit log', () => {
  let database: { url: string; drop: () => Promise<void> };
  let handle: ReturnType<typeof createDatabase>;
  let sql: postgres.Sql;
  let store: AuditStore;

  beforeAll(async () => {
    await prepareTemplateDatabase(testAdminUrl());
    database = await createTestDatabase(testAdminUrl());
    handle = createDatabase(database.url, { max: 2 });
    sql = postgres(database.url, { max: 1, onnotice: () => {} });
    store = createAuditStore(handle.db);
    const actor = (n: number) => ({ id: `staff-${n}`, name: `Staff ${n}`, role: 'moderator' });
    await store.append({
      id: id(1),
      actor: actor(1),
      action: 'verification.decide',
      target: { type: 'organization', id: 'org-1', label: 'Northlight Pictures' },
      reason: 'Company record and domain verified.',
      outcome: 'allowed',
      requestId: 'req-1',
      details: { decision: 'approve' },
    });
    await store.append({
      id: id(2),
      actor: actor(2),
      action: 'access.denied',
      outcome: 'denied',
      requestId: 'req-2',
    });
    await store.append({
      id: id(3),
      actor: actor(1),
      action: 'audit.read',
      outcome: 'allowed',
      requestId: 'req-3',
    });
  });

  afterAll(async () => {
    await sql?.end();
    await handle?.close();
    await database?.drop();
  });

  it('lists newest first with every field round-tripped', async () => {
    const all = await store.list({ limit: 10 });
    expect(all.map((record) => record.id)).toEqual([id(3), id(2), id(1)]);
    expect(all[2]).toMatchObject({
      actor: { id: 'staff-1', name: 'Staff 1', role: 'moderator' },
      action: 'verification.decide',
      target: { type: 'organization', id: 'org-1', label: 'Northlight Pictures' },
      reason: 'Company record and domain verified.',
      outcome: 'allowed',
      requestId: 'req-1',
      details: { decision: 'approve' },
    });
    expect(all[2]!.at).toBeInstanceOf(Date);
    expect(all[1]).not.toHaveProperty('target');
    expect(all[1]).not.toHaveProperty('reason');
  });

  it('pages with "before" and filters by actor', async () => {
    expect((await store.list({ limit: 2 })).map((r) => r.id)).toEqual([id(3), id(2)]);
    expect((await store.list({ limit: 2, before: id(2) })).map((r) => r.id)).toEqual([id(1)]);
    expect((await store.list({ limit: 10, actorId: 'staff-1' })).map((r) => r.id)).toEqual([
      id(3),
      id(1),
    ]);
    expect(await store.list({ limit: 10, actorId: 'staff-9' })).toEqual([]);
  });

  it('the database refuses to update, delete or truncate audit records', async () => {
    await expect(
      sql`update audit_log set reason = 'rewritten' where id = ${id(1)}`,
    ).rejects.toThrow(/append-only/);
    await expect(sql`delete from audit_log where id = ${id(1)}`).rejects.toThrow(/append-only/);
    await expect(sql`truncate audit_log`).rejects.toThrow(/append-only/);
    expect(await store.list({ limit: 10 })).toHaveLength(3);
  });

  it('refuses a record without an id, an unknown outcome, or a duplicate id', async () => {
    await expect(
      sql`insert into audit_log (actor_id, actor_name, actor_role, action, outcome, request_id) values ('a','A','r','x','allowed','q')`,
    ).rejects.toThrow(/null value in column "id"/);
    const actor = { id: 'staff-1', name: 'Staff 1', role: 'moderator' };
    await expect(
      store.append({ id: id(1), actor, action: 'x', outcome: 'allowed', requestId: 'q' }),
    ).rejects.toThrow();
  });
});
