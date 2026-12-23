import { describe, expect, it } from 'vitest';
import {
  accessLine,
  INVESTMENT_OFFER_PATTERN,
  introductionRules,
  investorStatusFacts,
  partnershipKinds,
  roomOpen,
  roomRules,
  waitingRequests,
} from './investor';

describe('investor access', () => {
  it('opens the room only while access is granted and not past its end date', () => {
    expect(roomOpen({ state: 'granted', expiresOn: '2027-01-10' }, '2027-01-10')).toBe(true);
    expect(roomOpen({ state: 'granted', expiresOn: '2027-01-10' }, '2027-01-11')).toBe(false);
    expect(roomOpen({ state: 'granted' }, '2027-01-11')).toBe(true);
    for (const state of ['none', 'requested', 'declined', 'expired'] as const) {
      expect(roomOpen({ state, expiresOn: '2099-01-01' }, '2027-01-01')).toBe(false);
    }
  });

  it('describes where access stands', () => {
    expect(accessLine({ state: 'granted', expiresOn: '2027-01-10' })).toBe(
      'Access granted until 10 Jan 2027',
    );
    expect(accessLine({ state: 'requested' })).toBe('Waiting for the owner');
    expect(accessLine({ state: 'none' })).toBe('Not requested');
  });

  it('lists unanswered requests oldest first', () => {
    const request = (id: string, status: string, day: number) => ({
      id,
      status,
      requestedAt: `2026-12-${String(day).padStart(2, '0')}T09:00:00.000Z`,
    });
    expect(
      waitingRequests([
        request('a', 'requested', 20),
        request('b', 'granted', 1),
        request('c', 'requested', 5),
      ]).map((r) => r.id),
    ).toEqual(['c', 'a']);
  });

  it('partnership kinds carry no amount, term or offer', () => {
    for (const kind of partnershipKinds) expect(kind).not.toMatch(INVESTMENT_OFFER_PATTERN);
  });

  it('the offer pattern catches amounts and offer language', () => {
    for (const text of [
      '£250,000 sought',
      '10% of the film',
      'Invest now',
      'equity available',
      'a return on your money',
      'strong financial returns',
      'Shares on offer',
    ]) {
      expect(text, text).toMatch(INVESTMENT_OFFER_PATTERN);
    }
    for (const text of [
      'Financing partner',
      'Pitch deck',
      'A ferry route in the Hebrides',
      'A daughter returns to the coast',
    ]) {
      expect(text, text).not.toMatch(INVESTMENT_OFFER_PATTERN);
    }
  });

  it('says plainly that nothing can be invested, paid or signed on the platform', () => {
    expect(investorStatusFacts.join(' ')).toContain('does not let you invest, pledge, pay or sign');
    expect(introductionRules.join(' ')).toContain('outside the platform');
    expect(roomRules[0]).toMatch(/^View only/);
  });
});
