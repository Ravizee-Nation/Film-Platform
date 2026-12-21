import { describe, expect, it } from 'vitest';
import {
  asksForOriginalWork,
  checkListingDraft,
  emptyListingDraft,
  LISTING_LIMITS,
  listingDraftHasContent,
  parseStoredListingDraft,
  SUBMISSION_TERMS,
  type ListingDraft,
} from './listing-draft';

const now = new Date('2026-12-21T12:00:00.000Z');
const complete: ListingDraft = {
  organizationId: 'org-1',
  title: 'Supporting cast for a returning drama',
  kind: 'casting_call',
  summary: 'Three supporting roles.',
  description: 'A returning drama needs three supporting actors.',
  location: 'Liverpool',
  workMode: 'on_site',
  compensation: 'paid',
  compensationNote: 'Union scale',
  dates: 'Six weeks from March 2027',
  deadline: '2027-01-31',
  materials: ['headshot', 'self_tape'],
  termsAccepted: true,
};
const check = (draft: ListingDraft, verified = true) => checkListingDraft(draft, { verified, now });

describe('a listing draft', () => {
  it('starts empty, and knows when anything has been entered', () => {
    const empty = emptyListingDraft('org-1');
    expect(listingDraftHasContent(empty)).toBe(false);
    expect(listingDraftHasContent({ ...empty, title: ' ' })).toBe(false);
    expect(listingDraftHasContent({ ...empty, title: 'A' })).toBe(true);
    expect(listingDraftHasContent({ ...empty, materials: ['resume'] })).toBe(true);
    expect(listingDraftHasContent({ ...empty, termsAccepted: true })).toBe(true);
  });

  it('is complete when everything required is there', () => {
    expect(check(complete)).toMatchObject({ complete: true, errors: {} });
    expect(check({ ...complete, deadline: '', materials: [] }).complete).toBe(true);
  });

  it('names every missing field on an empty draft', () => {
    const { complete: done, errors } = check(emptyListingDraft('org-1'));
    expect(done).toBe(false);
    expect(Object.keys(errors).sort()).toEqual(
      [
        'compensation',
        'dates',
        'description',
        'kind',
        'location',
        'summary',
        'termsAccepted',
        'title',
        'workMode',
      ].sort(),
    );
  });

  it('holds text to its limits', () => {
    const long = 'x'.repeat(LISTING_LIMITS.title + 1);
    expect(check({ ...complete, title: long }).errors.title).toContain('Shorten');
  });

  it('makes unpaid and expenses-only listings say what is offered instead', () => {
    for (const compensation of ['unpaid', 'expenses'] as const) {
      const errors = check({ ...complete, compensation, compensationNote: ' ' }).errors;
      expect(errors.compensationNote).toContain('instead of pay');
    }
    expect(
      check({ ...complete, compensation: 'unpaid', compensationNote: 'Student film; meals' })
        .complete,
    ).toBe(true);
    expect(check({ ...complete, compensation: 'paid', compensationNote: '' }).complete).toBe(true);
  });

  it('refuses a closing date that is not real or has passed, and allows today', () => {
    expect(check({ ...complete, deadline: '2027-02-30x' }).errors.deadline).toBe(
      'Enter a real date.',
    );
    expect(check({ ...complete, deadline: '2026-12-20' }).errors.deadline).toContain('not passed');
    expect(check({ ...complete, deadline: '2026-12-21' }).errors.deadline).toBeUndefined();
  });

  it('cannot be completed without accepting the submission terms', () => {
    expect(SUBMISSION_TERMS.join(' ')).toContain('no ownership');
    expect(check({ ...complete, termsAccepted: false }).errors.termsAccepted).toBeDefined();
  });

  it('lets an unverified organization write anything but send only collaboration requests', () => {
    const casting = check(complete, false);
    expect(casting.complete).toBe(true);
    expect(casting.approval.allowed).toBe(false);
    expect(casting.approval.note).toContain('verified');
    expect(check({ ...complete, kind: 'collaboration' }, false).approval.allowed).toBe(true);
    expect(check(complete, true).approval.allowed).toBe(true);
    expect(check({ ...complete, kind: '' }, false).approval.allowed).toBe(false);
  });

  it('knows when a listing asks for original creative work', () => {
    expect(asksForOriginalWork({ materials: ['headshot', 'resume'] })).toBe(false);
    expect(asksForOriginalWork({ materials: ['headshot', 'script'] })).toBe(true);
  });
});

describe('reading a stored draft', () => {
  it('restores a draft for the same organization', () => {
    expect(parseStoredListingDraft(JSON.parse(JSON.stringify(complete)), 'org-1')).toEqual(
      complete,
    );
  });

  it('ignores anything that is not a draft for this organization', () => {
    const empty = emptyListingDraft('org-2');
    expect(parseStoredListingDraft(complete, 'org-2')).toEqual(empty);
    for (const junk of [null, 'text', 42, []]) {
      expect(parseStoredListingDraft(junk, 'org-2')).toEqual(empty);
    }
  });

  it('drops values it does not recognise', () => {
    const restored = parseStoredListingDraft(
      {
        organizationId: 'org-1',
        title: 7,
        kind: 'takeover',
        workMode: 'on_site',
        compensation: 'equity',
        deadline: 'soon',
        materials: ['headshot', 'passport', 'script', 'headshot'],
        termsAccepted: 'yes',
        isAdmin: true,
      },
      'org-1',
    );
    expect(restored).toEqual({
      ...emptyListingDraft('org-1'),
      workMode: 'on_site',
      materials: ['headshot', 'script'],
    });
    expect('isAdmin' in restored).toBe(false);
  });
});
