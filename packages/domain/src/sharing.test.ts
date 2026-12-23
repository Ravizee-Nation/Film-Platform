import { describe, expect, it } from 'vitest';
import {
  activeShares,
  pendingRequests,
  sharingSummary,
  studioSharingSchema,
  type AccessRequest,
  type Share,
} from './sharing';

const share = (id: string, name: string, status: Share['status'] = 'active'): Share => ({
  id,
  recipient: { name, kind: 'organization', verified: true, id: null },
  items: ['Pilot script'],
  reason: 'application',
  context: 'A listing',
  applicationId: null,
  grantedAt: '2026-12-01T09:00:00.000Z',
  status,
  endedAt: status === 'ended' ? '2026-12-05T09:00:00.000Z' : null,
  endedReason: status === 'ended' ? 'You withdrew the application.' : null,
});

describe('sharing', () => {
  it('counts recipients, not shares, and only those whose access is active', () => {
    expect(sharingSummary([])).toBe('Nobody else can open your work right now.');
    expect(sharingSummary([share('a', 'Northlight', 'ended')])).toBe(
      'Nobody else can open your work right now.',
    );
    expect(sharingSummary([share('a', 'Northlight'), share('b', 'Northlight')])).toBe(
      '1 person or organization can open your work right now.',
    );
    expect(
      sharingSummary([
        share('a', 'Northlight'),
        share('b', 'Foundry'),
        share('c', 'Asante', 'ended'),
      ]),
    ).toBe('2 people or organizations can open your work right now.');
    expect(activeShares([share('a', 'x'), share('b', 'y', 'ended')]).map((s) => s.id)).toEqual([
      'a',
    ]);
  });

  it('picks out the requests waiting on the member', () => {
    const request = (id: string, status: AccessRequest['status']): AccessRequest => ({
      id,
      requester: { name: 'Northlight', kind: 'organization', verified: true, id: null },
      work: { title: 'Salt Road', kind: 'screenplay' },
      message: '',
      requestedAt: '2026-12-01T09:00:00.000Z',
      status,
      decidedAt: null,
    });
    expect(
      pendingRequests([request('a', 'pending'), request('b', 'declined')]).map((r) => r.id),
    ).toEqual(['a']);
  });

  it('a share must name at least one item', () => {
    const empty = { ...share('a', 'x'), items: [] };
    expect(
      studioSharingSchema.safeParse({
        viewer: { name: 'Lena Park', profileId: 'mem-lena' },
        shares: [empty],
        requests: [],
        demo: true,
      }).success,
    ).toBe(false);
  });
});
