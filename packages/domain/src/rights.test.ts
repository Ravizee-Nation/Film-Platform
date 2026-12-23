import { describe, expect, it } from 'vitest';
import {
  rightsComplaintSchema,
  rightsComplaintStatusLabels,
  rightsDecisionSchema,
  rightsDecisions,
  rightsStatusAfter,
  takedownBlocker,
} from './rights';

describe('rights complaints', () => {
  it('each decision leads to a status that has a label', () => {
    for (const decision of rightsDecisions) {
      const status = rightsStatusAfter(decision.key);
      expect(status).toBe(decision.status);
      expect(rightsComplaintStatusLabels[status]).toBeTruthy();
    }
  });

  it('an item is not taken down on an unconfirmed complaint', () => {
    const complainant = {
      name: 'Halden Music',
      capacity: 'agent',
      statementConfirmed: false,
    } as const;
    expect(takedownBlocker({ complainant })).toMatch(/Halden Music has not confirmed/);
    expect(
      takedownBlocker({ complainant: { ...complainant, statementConfirmed: true } }),
    ).toBeNull();
  });

  it('a decision needs a reason', () => {
    expect(rightsDecisionSchema.safeParse({ decision: 'remove', reason: 'short' }).success).toBe(
      false,
    );
    expect(
      rightsDecisionSchema.safeParse({
        decision: 'reject',
        reason: 'The work described is not the item.',
      }).success,
    ).toBe(true);
    expect(
      rightsDecisionSchema.safeParse({ decision: 'delete', reason: 'Long enough reason.' }).success,
    ).toBe(false);
  });

  it('the contract has no field for the complainant’s contact details', () => {
    const shape = rightsComplaintSchema.shape.complainant.shape;
    expect(Object.keys(shape).sort()).toEqual(['capacity', 'name', 'statementConfirmed']);
  });
});
