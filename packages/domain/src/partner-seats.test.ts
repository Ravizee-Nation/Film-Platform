import { describe, expect, it } from 'vitest';
import { removableSeats, seatRemovalBlocker, seatRemovalSchema, seatsInUse } from './partner-seats';

const seats = [
  { id: 'a', role: 'owner', status: 'active' },
  { id: 'b', role: 'admin', status: 'active' },
  { id: 'c', role: 'recruiter', status: 'invited' },
  { id: 'd', role: 'reviewer', status: 'removed' },
] as const;

describe('partner seats', () => {
  it('counts active and invited seats, not removed ones', () => {
    expect(seatsInUse(seats)).toBe(3);
  });

  it('never lets the only owner seat be removed', () => {
    expect(seatRemovalBlocker(seats, 'a')).toMatch(/only owner seat/);
    expect(removableSeats(seats).map((seat) => seat.id)).toEqual(['b', 'c']);
  });

  it('lets an owner go when another active owner remains', () => {
    const two = [...seats, { id: 'e', role: 'owner', status: 'active' } as const];
    expect(seatRemovalBlocker(two, 'a')).toBeNull();
    // An invited owner has not accepted, so does not count as the one who remains.
    const invited = [...seats, { id: 'e', role: 'owner', status: 'invited' } as const];
    expect(seatRemovalBlocker(invited, 'a')).toMatch(/only owner seat/);
    expect(seatRemovalBlocker(invited, 'e')).toBeNull();
  });

  it('refuses a seat that is unknown or already removed', () => {
    expect(seatRemovalBlocker(seats, 'zz')).toBe('This seat does not exist.');
    expect(seatRemovalBlocker(seats, 'd')).toBe('This seat has already been removed.');
  });

  it('a removal needs a seat and a real reason', () => {
    expect(
      seatRemovalSchema.safeParse({ seatId: 'b', reason: 'Left the company in May.' }).success,
    ).toBe(true);
    expect(seatRemovalSchema.safeParse({ seatId: 'b', reason: 'gone' }).success).toBe(false);
    expect(
      seatRemovalSchema.safeParse({ seatId: '', reason: 'Left the company in May.' }).success,
    ).toBe(false);
  });
});
