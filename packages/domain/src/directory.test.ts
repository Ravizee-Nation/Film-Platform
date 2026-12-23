import { describe, expect, it } from 'vitest';
import {
  describeDiscoverQuery,
  disciplineGroupOf,
  disciplineGroups,
  disciplineLabel,
  disciplines,
  discoverQuerySchema,
  materialsLine,
} from './directory';
import { initialListState, listReducer, listStateFrom } from './list-state';

describe('disciplines', () => {
  it('have unique keys, and every one belongs to a known group', () => {
    const keys = disciplines.map((d) => d.key);
    expect(new Set(keys).size).toBe(keys.length);
    const groups = new Set<string>(disciplineGroups.map((g) => g.key));
    for (const d of disciplines) expect(groups.has(d.group)).toBe(true);
  });

  it('every group has at least three disciplines (performers, music, writing, directing, crew, business)', () => {
    for (const group of disciplineGroups) {
      expect(disciplines.filter((d) => d.group === group.key).length).toBeGreaterThanOrEqual(3);
    }
  });

  it('labels and groups resolve; unknown keys fall back safely', () => {
    expect(disciplineLabel('voice_artist')).toBe('Voice artist');
    expect(disciplineGroupOf('composer')).toBe('music');
    expect(disciplineLabel('unknown')).toBe('unknown');
    expect(disciplineGroupOf('unknown')).toBeUndefined();
  });
});

describe('discover query', () => {
  it('defaults to people, 12 per page; trims text; rejects bad values', () => {
    expect(discoverQuerySchema.parse({})).toEqual({ type: 'people', limit: 12 });
    expect(discoverQuerySchema.parse({ q: '  dancer  ' }).q).toBe('dancer');
    expect(discoverQuerySchema.safeParse({ type: 'pets' }).success).toBe(false);
    expect(discoverQuerySchema.safeParse({ group: 'sports' }).success).toBe(false);
    expect(discoverQuerySchema.safeParse({ q: 'x'.repeat(81) }).success).toBe(false);
    expect(discoverQuerySchema.safeParse({ limit: '51' }).success).toBe(false);
  });

  it('describes the active filters in words', () => {
    expect(describeDiscoverQuery({ type: 'people' })).toBe('All people');
    expect(
      describeDiscoverQuery({
        type: 'people',
        group: 'music',
        location: 'Leeds',
        available: 'true',
        q: 'strings',
      }),
    ).toBe('People: Music, in Leeds, available now, matching "strings"');
    expect(describeDiscoverQuery({ type: 'projects', group: 'music', q: 'ferry' })).toBe(
      'Projects: matching "ferry"',
    );
  });
});

describe('listReducer', () => {
  type Item = { id: string };
  type Query = { q: string };
  const page = (ids: string[], nextCursor?: string) => ({
    items: ids.map((id) => ({ id })),
    nextCursor,
    total: 9,
    demo: true,
  });
  const loading = listReducer(initialListState<Item, Query>({ q: '' }), {
    type: 'load',
    query: { q: 'a' },
    requestId: 1,
  });

  it('loads, reports the total, and distinguishes empty from ready', () => {
    const ready = listReducer(loading, {
      type: 'loaded',
      requestId: 1,
      page: page(['1', '2'], 'c'),
    });
    expect(ready).toMatchObject({
      status: 'ready',
      total: 9,
      demo: true,
      nextCursor: 'c',
      query: { q: 'a' },
    });
    expect(
      listReducer(loading, { type: 'loaded', requestId: 1, page: { items: [], total: 0 } }),
    ).toMatchObject({
      status: 'empty',
      total: 0,
      demo: false,
    });
  });

  it('ignores stale responses and failures', () => {
    const next = listReducer(loading, { type: 'load', query: { q: 'b' }, requestId: 2 });
    expect(listReducer(next, { type: 'loaded', requestId: 1, page: page(['old']) })).toBe(next);
    expect(listReducer(next, { type: 'failed', requestId: 1 })).toBe(next);
    expect(listReducer(next, { type: 'failed', requestId: 2 }).status).toBe('error');
  });

  it('load more appends without duplicates; failure keeps items', () => {
    const ready = listReducer(loading, {
      type: 'loaded',
      requestId: 1,
      page: page(['1', '2'], 'c'),
    });
    const more = listReducer(ready, { type: 'more' });
    expect(listReducer(more, { type: 'more' })).toBe(more);
    expect(
      listReducer(more, { type: 'moreLoaded', requestId: 1, page: page(['2', '3']) }).items,
    ).toEqual([{ id: '1' }, { id: '2' }, { id: '3' }]);
    expect(listReducer(more, { type: 'moreFailed', requestId: 1 })).toMatchObject({
      more: 'error',
      status: 'ready',
    });
    expect(listReducer(more, { type: 'moreLoaded', requestId: 0, page: page(['x']) })).toBe(more);
  });

  it('starts from a server-rendered page, or from an error when there is none', () => {
    expect(listStateFrom<Item, Query>({ q: '' }, page(['1']))).toMatchObject({
      status: 'ready',
      requestId: 0,
    });
    expect(listStateFrom<Item, Query>({ q: '' }, null).status).toBe('error');
  });
});

describe('materialsLine', () => {
  it('says how much of a project is shared on request', () => {
    expect(materialsLine([])).toBe('No materials have been added.');
    expect(materialsLine([{ access: 'public' }])).toBe('Everything listed here is public.');
    expect(materialsLine([{ access: 'on_request' }])).toBe('1 of 1 material is shared on request.');
    expect(
      materialsLine([{ access: 'public' }, { access: 'on_request' }, { access: 'on_request' }]),
    ).toBe('2 of 3 materials are shared on request.');
  });
});
