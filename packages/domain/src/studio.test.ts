import { describe, expect, it } from 'vitest';
import { personProfileSchema } from './directory';
import {
  addToList,
  checkCredit,
  checkPortfolioItem,
  checkStudio,
  checkWork,
  DEFAULT_VISIBILITY,
  emptyStudio,
  nextEntryId,
  parseStoredStudio,
  publicProfileOf,
  setPrimaryDiscipline,
  skillLimits,
  STUDIO_LIMITS,
  studioDraftSchema,
  studioHasContent,
  toggleDiscipline,
  visibilityCounts,
  workVisibilityLevels,
  workVisibilitySchema,
  type StudioDraft,
} from './studio';

const filled = (over: Partial<StudioDraft> = {}): StudioDraft => ({
  ...emptyStudio(),
  name: 'Lena Park',
  headline: 'Screenwriter',
  location: 'Glasgow',
  about: 'Writes grounded character drama about work and family.',
  disciplines: ['screenwriter', 'script_editor'],
  primaryDiscipline: 'screenwriter',
  skills: ['Feature drama', 'Script notes', 'Adaptation'],
  languages: ['English'],
  credits: [
    { id: 'credit-1', title: 'Small Hours', role: 'Writer', year: 2024, format: 'Short film' },
    { id: 'credit-2', title: 'Salt Road', role: 'Writer', year: 2027, format: 'Feature film' },
  ],
  portfolio: [
    {
      id: 'item-1',
      title: 'Sample',
      kind: 'document',
      description: 'Ten pages',
      visibility: 'public',
    },
    {
      id: 'item-2',
      title: 'Reading',
      kind: 'video',
      description: 'Table read',
      visibility: 'members',
    },
    {
      id: 'item-3',
      title: 'Notes',
      kind: 'document',
      description: 'Notes',
      visibility: 'on_request',
    },
    {
      id: 'item-4',
      title: 'Old draft',
      kind: 'document',
      description: 'Draft',
      visibility: 'private',
    },
  ],
  works: [
    {
      id: 'work-1',
      title: 'Salt Road',
      kind: 'screenplay',
      logline: 'A road.',
      visibility: 'on_request',
    },
    { id: 'work-2', title: 'Secret', kind: 'treatment', logline: '', visibility: 'private' },
  ],
  ...over,
});

describe('a new studio', () => {
  it('is empty, valid and has nothing visible to anyone', () => {
    const draft = emptyStudio();
    expect(studioDraftSchema.parse(draft)).toEqual(draft);
    expect(studioHasContent(draft)).toBe(false);
    expect(publicProfileOf(draft)).toBeNull();
    expect(DEFAULT_VISIBILITY).toBe('private');
  });

  it('counts as started once anything is entered', () => {
    expect(studioHasContent({ ...emptyStudio(), about: 'x' })).toBe(true);
    expect(studioHasContent({ ...emptyStudio(), name: '   ' })).toBe(false);
    expect(studioHasContent(toggleDiscipline(emptyStudio(), 'actor'))).toBe(true);
  });
});

describe('disciplines', () => {
  it('the first chosen becomes primary and more can be added', () => {
    let draft = toggleDiscipline(emptyStudio(), 'actor');
    draft = toggleDiscipline(draft, 'vocalist');
    expect(draft.disciplines).toEqual(['actor', 'vocalist']);
    expect(draft.primaryDiscipline).toBe('actor');
  });

  it('removing the primary promotes the next; removing the last leaves none', () => {
    let draft = toggleDiscipline(toggleDiscipline(emptyStudio(), 'actor'), 'vocalist');
    draft = toggleDiscipline(draft, 'actor');
    expect(draft.primaryDiscipline).toBe('vocalist');
    draft = toggleDiscipline(draft, 'vocalist');
    expect(draft).toMatchObject({ disciplines: [], primaryDiscipline: null });
  });

  it('removing a non-primary keeps the primary', () => {
    let draft = toggleDiscipline(toggleDiscipline(emptyStudio(), 'actor'), 'vocalist');
    draft = toggleDiscipline(draft, 'vocalist');
    expect(draft.primaryDiscipline).toBe('actor');
  });

  it('stops at the limit', () => {
    const keys = ['actor', 'dancer', 'vocalist', 'composer', 'director', 'editor'] as const;
    const full = keys.reduce(toggleDiscipline, emptyStudio());
    expect(full.disciplines).toHaveLength(STUDIO_LIMITS.disciplines);
    expect(toggleDiscipline(full, 'gaffer')).toBe(full);
  });

  it('only a chosen discipline can be made primary', () => {
    const draft = toggleDiscipline(toggleDiscipline(emptyStudio(), 'actor'), 'vocalist');
    expect(setPrimaryDiscipline(draft, 'vocalist').primaryDiscipline).toBe('vocalist');
    expect(setPrimaryDiscipline(draft, 'gaffer')).toBe(draft);
  });
});

describe('skills and languages', () => {
  it('trims, collapses spaces and appends', () => {
    expect(addToList(['Editing'], '  Stage   combat ', skillLimits)).toEqual({
      ok: true,
      list: ['Editing', 'Stage combat'],
    });
  });

  it('refuses blanks, duplicates in any case, long entries and a full list', () => {
    expect(addToList([], '   ', skillLimits)).toMatchObject({ ok: false });
    expect(addToList(['Editing'], 'editing', skillLimits)).toEqual({
      ok: false,
      error: '"editing" is already on your list.',
    });
    expect(addToList([], 'x'.repeat(41), skillLimits)).toMatchObject({ ok: false });
    const full = Array.from({ length: 8 }, (_, i) => `Skill ${i}`);
    expect(addToList(full, 'One more', skillLimits)).toEqual({
      ok: false,
      error: 'You can list up to 8. Remove one to add another.',
    });
  });
});

describe('entries', () => {
  it('ids continue from the highest and ignore other shapes', () => {
    expect(nextEntryId([], 'credit')).toBe('credit-1');
    expect(
      nextEntryId([{ id: 'credit-2' }, { id: 'credit-7' }, { id: 'pf-lena-1' }], 'credit'),
    ).toBe('credit-8');
  });

  it('a credit needs a title, a role and a sensible year', () => {
    expect(
      checkCredit({ title: ' Salt  Road ', role: 'Writer', year: '2027', format: '' }, 2026),
    ).toEqual({
      ok: true,
      value: { title: 'Salt Road', role: 'Writer', year: 2027, format: '' },
    });
    const bad = checkCredit({ title: '', role: ' ', year: '27', format: 'x'.repeat(41) }, 2026);
    expect(bad).toEqual({
      ok: false,
      errors: {
        title: 'Add the title of the production.',
        role: 'Add your role on it.',
        year: 'Enter a four-digit year, like 2026.',
        format: 'Keep this to 40 characters.',
      },
    });
    for (const year of ['1899', '2029']) {
      expect(checkCredit({ title: 'A', role: 'B', year, format: '' }, 2026)).toEqual({
        ok: false,
        errors: { year: 'Enter a year between 1900 and 2028.' },
      });
    }
  });

  it('a portfolio item needs a title, a description and the rights confirmation', () => {
    const input = {
      title: 'Reel',
      kind: 'video' as const,
      description: 'Two scenes',
      visibility: 'private' as const,
      rightsConfirmed: true,
    };
    expect(checkPortfolioItem(input)).toEqual({ ok: true, value: input });
    expect(
      checkPortfolioItem({ ...input, title: '', description: '', rightsConfirmed: false }),
    ).toEqual({
      ok: false,
      errors: {
        title: 'Give this item a title.',
        description: 'Describe what it shows. Screen readers read this out.',
        rights: 'Confirm that this is yours to show.',
      },
    });
  });

  it('a work needs a title and the rights confirmation, and can never be public', () => {
    const input = {
      title: 'Salt Road',
      kind: 'screenplay' as const,
      logline: '',
      visibility: 'private' as const,
      rightsConfirmed: true,
    };
    expect(checkWork(input)).toEqual({ ok: true, value: input });
    expect(checkWork({ ...input, rightsConfirmed: false, logline: 'x'.repeat(301) })).toEqual({
      ok: false,
      errors: {
        logline: 'Keep this to 300 characters.',
        rights: 'Confirm that this work is yours to share.',
      },
    });
    expect(workVisibilityLevels.map((level) => level.key)).toEqual([
      'private',
      'on_request',
      'members',
    ]);
    expect(workVisibilitySchema.safeParse('public').success).toBe(false);
    const work = { ...filled().works[0]!, visibility: 'public' };
    expect(studioDraftSchema.safeParse({ ...filled(), works: [work] }).success).toBe(false);
  });
});

describe('progress', () => {
  it('an empty studio has nothing done and is not ready', () => {
    const check = checkStudio(emptyStudio());
    expect(check).toMatchObject({ done: 0, total: 7, percent: 0, ready: false });
    expect(check.errors).toEqual({
      name: 'Add the name you work under.',
      disciplines: 'Choose at least one discipline.',
    });
  });

  it('a name and a discipline are enough to be ready', () => {
    const draft = toggleDiscipline({ ...emptyStudio(), name: 'Lena Park' }, 'screenwriter');
    const check = checkStudio(draft);
    expect(check).toMatchObject({ done: 2, percent: 29, ready: true, errors: {} });
    expect(check.steps.filter((step) => !step.done).map((step) => step.key)).toEqual([
      'headline',
      'about',
      'skills',
      'credits',
      'portfolio',
    ]);
  });

  it('a filled studio is complete, and every step names its editor', () => {
    const check = checkStudio(filled());
    expect(check).toMatchObject({ done: 7, percent: 100, ready: true });
    expect(new Set(check.steps.map((step) => step.section))).toEqual(
      new Set(['profile', 'credits', 'portfolio']),
    );
  });

  it('a short About or too few skills are not done yet', () => {
    const check = checkStudio(filled({ about: 'Short.', skills: ['One'] }));
    expect(check.steps.find((step) => step.key === 'about')!.done).toBe(false);
    expect(check.steps.find((step) => step.key === 'skills')!.done).toBe(false);
  });
});

describe('what a visitor receives', () => {
  it('is a valid public profile with only public portfolio items', () => {
    const profile = publicProfileOf(filled())!;
    expect(personProfileSchema.parse(profile)).toEqual(profile);
    expect(profile.portfolio).toEqual([
      { id: 'item-1', title: 'Sample', kind: 'document', alt: 'Ten pages' },
    ]);
  });

  it('counts members-only and on-request items, and never mentions private ones', () => {
    const profile = publicProfileOf(filled())!;
    expect(profile.restrictedPortfolioCount).toBe(2);
    expect(profile.portfolioCount).toBe(3);
    expect(JSON.stringify(profile)).not.toContain('Old draft');
  });

  it('never includes written works, whatever their visibility', () => {
    const text = JSON.stringify(publicProfileOf(filled()));
    expect(text).not.toContain('Secret');
    expect(text).not.toContain('A road.');
    expect(text).not.toContain('work-1');
  });

  it('puts the primary discipline first and the newest credit first, without entry ids', () => {
    const profile = publicProfileOf(filled({ primaryDiscipline: 'script_editor' }))!;
    expect(profile.disciplines).toEqual(['script_editor', 'screenwriter']);
    expect(profile.credits.map((credit) => credit.title)).toEqual(['Salt Road', 'Small Hours']);
    expect(profile.credits[0]).not.toHaveProperty('id');
  });

  it('is never verified from a draft, and carries the sample flag', () => {
    expect(publicProfileOf(filled())).toMatchObject({
      verified: false,
      synthetic: false,
      id: 'me',
    });
    expect(publicProfileOf(filled({ sample: true }), 'x')).toMatchObject({
      synthetic: true,
      id: 'x',
    });
  });

  it('does not exist until the required steps are done', () => {
    expect(publicProfileOf(filled({ name: ' ' }))).toBeNull();
    expect(publicProfileOf(filled({ disciplines: [], primaryDiscipline: null }))).toBeNull();
  });

  it('counts items by visibility across portfolio and works', () => {
    expect(visibilityCounts(filled())).toEqual({
      private: 2,
      on_request: 2,
      members: 1,
      public: 1,
    });
  });
});

describe('reading a stored studio', () => {
  it('round-trips through JSON', () => {
    expect(parseStoredStudio(JSON.parse(JSON.stringify(filled())))).toEqual(filled());
  });

  it('discards anything that is not exactly a studio', () => {
    for (const bad of [
      null,
      'text',
      42,
      [],
      {},
      { ...filled(), version: 2 },
      { ...filled(), name: 'x'.repeat(81) },
      { ...filled(), disciplines: ['wizard'] },
      { ...filled(), portfolio: [{ ...filled().portfolio[0], visibility: 'everyone' }] },
    ]) {
      expect(parseStoredStudio(bad)).toEqual(emptyStudio());
    }
  });

  it('repairs a primary discipline that is not in the list, and duplicates', () => {
    const repaired = parseStoredStudio({
      ...filled(),
      disciplines: ['actor', 'actor', 'vocalist'],
      primaryDiscipline: 'director',
    });
    expect(repaired).toMatchObject({
      disciplines: ['actor', 'vocalist'],
      primaryDiscipline: 'actor',
    });
    expect(
      parseStoredStudio({ ...filled(), disciplines: [], primaryDiscipline: 'actor' }),
    ).toMatchObject({
      primaryDiscipline: null,
    });
  });
});
