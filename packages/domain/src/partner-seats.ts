import { z } from 'zod';
import { reasonSchema } from './staff';
import { seatRoleSchema, verificationStateSchema } from './workspace';

/**
 * Agency oversight of partner seats. Staff can see who holds a seat in an organization
 * and take a seat away, with a reason. They cannot hand out seats, change roles or act
 * as a seat holder: giving access stays with the organization's own owners and admins.
 * No plan or price appears here: pricing is an open owner decision.
 */
export const partnerSeatStatuses = ['active', 'invited', 'removed'] as const;
export type PartnerSeatStatus = (typeof partnerSeatStatuses)[number];
export const partnerSeatStatusLabels: Record<PartnerSeatStatus, string> = {
  active: 'Active',
  invited: 'Invited',
  removed: 'Removed by the agency',
};

export const partnerSeatSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: seatRoleSchema,
  status: z.enum(partnerSeatStatuses),
  since: z.iso.datetime(),
  removedBy: z.string().optional(),
});
export type PartnerSeat = z.infer<typeof partnerSeatSchema>;

export const partnerOrganizationSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    kind: z.string(),
    verification: verificationStateSchema,
    seatLimit: z.number().int().min(1),
    /** Active and invited seats both count; removed ones do not. */
    seatsUsed: z.number().int().nonnegative(),
    synthetic: z.boolean(),
  })
  .meta({ id: 'PartnerOrganization' });
export type PartnerOrganization = z.infer<typeof partnerOrganizationSchema>;

export const partnerOrganizationDetailSchema = partnerOrganizationSchema
  .extend({ seats: z.array(partnerSeatSchema) })
  .meta({ id: 'PartnerOrganizationDetail' });
export type PartnerOrganizationDetail = z.infer<typeof partnerOrganizationDetailSchema>;

export const partnerOrganizationListSchema = z
  .object({ items: z.array(partnerOrganizationSchema), demo: z.boolean() })
  .meta({ id: 'PartnerOrganizationList' });

export const seatRemovalSchema = z
  .object({ seatId: z.string().min(1).max(64), reason: reasonSchema })
  .meta({ id: 'SeatRemoval' });
export type SeatRemoval = z.infer<typeof seatRemovalSchema>;

type SeatLike = Pick<PartnerSeat, 'id' | 'role' | 'status'>;

export function seatsInUse(seats: readonly SeatLike[]): number {
  return seats.filter((seat) => seat.status !== 'removed').length;
}

/**
 * Why a seat cannot be removed, or null when it can. An organization always keeps at
 * least one active owner: removing the last one would leave nobody able to run it.
 */
export function seatRemovalBlocker(seats: readonly SeatLike[], seatId: string): string | null {
  const seat = seats.find((candidate) => candidate.id === seatId);
  if (!seat) return 'This seat does not exist.';
  if (seat.status === 'removed') return 'This seat has already been removed.';
  const activeOwners = seats.filter(
    (candidate) => candidate.role === 'owner' && candidate.status === 'active',
  );
  if (seat.role === 'owner' && seat.status === 'active' && activeOwners.length === 1) {
    return 'This is the only owner seat. An organization must keep one owner, so it cannot be removed here.';
  }
  return null;
}

export function removableSeats<T extends SeatLike>(seats: readonly T[]): T[] {
  return seats.filter((seat) => seatRemovalBlocker(seats, seat.id) === null);
}
