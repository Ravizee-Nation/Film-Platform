import { describe, expect, it } from 'vitest';
import { connectionRules, connectionsSummary, oldestRequestsFirst } from './connections';

describe('connections', () => {
  it('summarizes with correct singular and plural, mentioning requests only when some wait', () => {
    expect(
      connectionsSummary({ connections: [1], incoming: [], following: [1, 2], followerCount: 1 }),
    ).toBe('1 connection · 1 follower · following 2');
    expect(
      connectionsSummary({
        connections: [1, 2],
        incoming: [1, 2],
        following: [],
        followerCount: 38,
      }),
    ).toBe('2 connections · 38 followers · following 0 · 2 requests waiting');
  });

  it('orders waiting requests oldest first without changing the input', () => {
    const requests = [
      { id: 'b', requestedAt: '2026-12-20T09:00:00.000Z' },
      { id: 'a', requestedAt: '2026-12-01T09:00:00.000Z' },
    ];
    expect(oldestRequestsFirst(requests).map((r) => r.id)).toEqual(['a', 'b']);
    expect(requests[0]!.id).toBe('b');
  });

  it('says that declining and removing are never announced', () => {
    expect(connectionRules.join(' ')).toMatch(/decline without you being told/);
    expect(connectionRules.join(' ')).toMatch(/They are not told/);
  });
});
