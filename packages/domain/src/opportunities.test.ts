import { describe, expect, it } from 'vitest';
import {
  APPLICATION_NOTE_MAX,
  checkDraft,
  draftHasContent,
  emptyDraft,
  materialField,
  needsRightsConfirmation,
  NOTE_FIELD,
  parseStoredDraft,
  questionField,
  RIGHTS_FIELD,
} from './application-draft';
import {
  daysUntil,
  describeOpportunityQuery,
  formatDate,
  formatDeadline,
  opportunityCategories,
  opportunityCategoryOf,
  opportunityKindLabel,
  opportunityKinds,
  opportunityQuerySchema,
  opportunityStatus,
  type OpportunityDetail,
} from './opportunities';

const now = new Date('2026-12-21T15:30:00Z');

describe('opportunity kinds', () => {
  it('have unique keys and each belongs to a real category', () => {
    const keys = opportunityKinds.map((kind) => kind.key);
    expect(new Set(keys).size).toBe(keys.length);
    const categories = new Set<string>(opportunityCategories.map((category) => category.key));
    for (const kind of opportunityKinds) expect(categories.has(kind.category)).toBe(true);
  });

  it('every category except "all" has at least one kind', () => {
    for (const category of opportunityCategories.filter((c) => c.key !== 'all')) {
      expect(opportunityKinds.some((kind) => kind.category === category.key)).toBe(true);
    }
  });

  it('labels and categories resolve; unknown keys fall back safely', () => {
    expect(opportunityKindLabel('crew_job')).toBe('Production job');
    expect(opportunityCategoryOf('competition')).toBe('submissions');
    expect(opportunityKindLabel('nope')).toBe('nope');
    expect(opportunityCategoryOf('nope')).toBeUndefined();
  });
});

describe('deadlines', () => {
  it('counts whole days, staying open through the deadline day', () => {
    expect(daysUntil('2026-12-21', now)).toBe(0);
    expect(daysUntil('2026-12-22', now)).toBe(1);
    expect(daysUntil('2026-12-20', now)).toBe(-1);
  });

  it('status: open, closing soon within seven days, closed after the day ends', () => {
    expect(opportunityStatus(undefined, now)).toBe('open');
    expect(opportunityStatus('2027-01-18', now)).toBe('open');
    expect(opportunityStatus('2026-12-29', now)).toBe('open');
    expect(opportunityStatus('2026-12-28', now)).toBe('closing_soon');
    expect(opportunityStatus('2026-12-21', now)).toBe('closing_soon');
    expect(opportunityStatus('2026-12-20', now)).toBe('closed');
    expect(opportunityStatus('2026-12-21', new Date('2026-12-21T23:59:59Z'))).toBe('closing_soon');
    expect(opportunityStatus('2026-12-21', new Date('2026-12-22T00:00:00Z'))).toBe('closed');
  });

  it('formats dates and deadline lines the same on every platform', () => {
    expect(formatDate('2027-01-18')).toBe('18 Jan 2027');
    expect(formatDate('2026-12-05')).toBe('5 Dec 2026');
    expect(formatDeadline(undefined, now)).toBe('No closing date');
    expect(formatDeadline('2027-01-18', now)).toBe('Closes 18 Jan 2027 · 28 days left');
    expect(formatDeadline('2026-12-22', now)).toBe('Closes 22 Dec 2026 · 1 day left');
    expect(formatDeadline('2026-12-21', now)).toBe('Closes 21 Dec 2026 · last day');
    expect(formatDeadline('2026-11-30', now)).toBe('Closed 30 Nov 2026');
  });
});

describe('opportunity query', () => {
  it('defaults to everything, 12 per page; trims text; rejects bad values', () => {
    expect(opportunityQuerySchema.parse({})).toEqual({ category: 'all', limit: 12 });
    expect(opportunityQuerySchema.parse({ q: '  dancer ' }).q).toBe('dancer');
    expect(opportunityQuerySchema.safeParse({ category: 'lottery' }).success).toBe(false);
    expect(opportunityQuerySchema.safeParse({ group: 'sports' }).success).toBe(false);
    expect(opportunityQuerySchema.safeParse({ paid: 'maybe' }).success).toBe(false);
    expect(opportunityQuerySchema.safeParse({ limit: 51 }).success).toBe(false);
    expect(opportunityQuerySchema.safeParse({ q: 'x'.repeat(81) }).success).toBe(false);
  });

  it('describes the active filters in words', () => {
    expect(describeOpportunityQuery({ category: 'all' })).toBe('All opportunities');
    expect(describeOpportunityQuery({ category: 'casting' })).toBe('Casting');
    expect(
      describeOpportunityQuery({
        category: 'jobs',
        group: 'crew',
        location: 'Manchester',
        paid: 'true',
        q: 'director',
      }),
    ).toBe(
      'Jobs and gigs: for Camera, edit and crew, in Manchester, paid only, matching "director"',
    );
    expect(describeOpportunityQuery({ category: 'all', paid: 'true' })).toBe(
      'Opportunities: paid only',
    );
  });
});

const listing: Pick<OpportunityDetail, 'id' | 'materials' | 'questions'> = {
  id: 'opp-1',
  materials: [
    { key: 'headshot', kind: 'headshot', label: 'Headshot', required: true, originalWork: false },
    { key: 'tape', kind: 'self_tape', label: 'Self-tape', required: true, originalWork: true },
    { key: 'reel', kind: 'showreel', label: 'Showreel', required: false, originalWork: true },
  ],
  questions: [
    { key: 'dates', label: 'Available?', type: 'yes_no', required: true, maxLength: 3 },
    { key: 'why', label: 'Why you?', type: 'long_text', required: true, maxLength: 20 },
    { key: 'agent', label: 'Agent', type: 'text', required: false, maxLength: 10 },
  ],
};

describe('application draft', () => {
  it('an empty draft lists every required item and reports progress', () => {
    const check = checkDraft(listing, emptyDraft('opp-1'));
    expect(check.complete).toBe(false);
    expect(check.done).toBe(0);
    expect(check.total).toBe(5);
    expect(Object.keys(check.errors).sort()).toEqual(
      [
        materialField('headshot'),
        materialField('tape'),
        questionField('dates'),
        questionField('why'),
        RIGHTS_FIELD,
      ].sort(),
    );
    expect(check.errors[questionField('dates')]).toBe('Choose yes or no.');
  });

  it('is complete once required materials, answers and the rights confirmation are in', () => {
    const draft = {
      ...emptyDraft('opp-1'),
      materialsReady: { headshot: true, tape: true },
      answers: { dates: 'yes', why: 'Trained for it' },
      rightsConfirmed: true,
    };
    expect(checkDraft(listing, draft)).toEqual({ complete: true, errors: {}, done: 5, total: 5 });
  });

  it('rejects over-long answers and notes, optional ones included, and bad yes/no values', () => {
    const draft = {
      ...emptyDraft('opp-1'),
      materialsReady: { headshot: true, tape: true },
      answers: { dates: 'perhaps', why: 'x'.repeat(21), agent: 'y'.repeat(11) },
      note: 'n'.repeat(APPLICATION_NOTE_MAX + 1),
      rightsConfirmed: true,
    };
    const check = checkDraft(listing, draft);
    expect(check.complete).toBe(false);
    expect(check.errors[questionField('dates')]).toBe('Choose yes or no.');
    expect(check.errors[questionField('why')]).toContain('20 characters (it has 21)');
    expect(check.errors[questionField('agent')]).toContain('10 characters');
    expect(check.errors[NOTE_FIELD]).toContain(String(APPLICATION_NOTE_MAX));
    expect(check.done).toBe(3);
  });

  it('whitespace is not an answer', () => {
    const draft = { ...emptyDraft('opp-1'), answers: { why: '   ' } };
    expect(checkDraft(listing, draft).errors[questionField('why')]).toBe('Answer this question.');
    expect(draftHasContent(draft)).toBe(false);
  });

  it('asks for the rights confirmation only when original work is involved', () => {
    expect(needsRightsConfirmation(listing)).toBe(true);
    const rsvp = { materials: [], questions: [] };
    expect(needsRightsConfirmation(rsvp)).toBe(false);
    expect(checkDraft(rsvp, emptyDraft('evt'))).toEqual({
      complete: true,
      errors: {},
      done: 0,
      total: 0,
    });
  });

  it('knows whether anything has been entered', () => {
    expect(draftHasContent(emptyDraft('opp-1'))).toBe(false);
    expect(draftHasContent({ ...emptyDraft('opp-1'), materialsReady: { headshot: true } })).toBe(
      true,
    );
    expect(draftHasContent({ ...emptyDraft('opp-1'), note: 'Hello' })).toBe(true);
  });

  it('reads stored drafts defensively', () => {
    expect(parseStoredDraft(null, listing)).toEqual(emptyDraft('opp-1'));
    expect(parseStoredDraft('junk', listing)).toEqual(emptyDraft('opp-1'));
    expect(parseStoredDraft({ opportunityId: 'other', note: 'x' }, listing)).toEqual(
      emptyDraft('opp-1'),
    );
    expect(
      parseStoredDraft(
        {
          opportunityId: 'opp-1',
          materialsReady: { headshot: true, tape: 'yes', injected: true },
          answers: { why: 'Because', dates: 5, extra: 'dropped' },
          note: 7,
          rightsConfirmed: 'true',
        },
        listing,
      ),
    ).toEqual({
      opportunityId: 'opp-1',
      materialsReady: { headshot: true },
      answers: { why: 'Because' },
      note: '',
      rightsConfirmed: false,
    });
    expect(
      parseStoredDraft({ opportunityId: 'opp-1', materialsReady: [], answers: 'x' }, listing),
    ).toEqual(emptyDraft('opp-1'));
  });
});
