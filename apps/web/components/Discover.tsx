'use client';

import type { DiscoverItem, DiscoverPage, DiscoverPageResult } from '@film/contracts';
import {
  describeDiscoverQuery,
  disciplineGroups,
  discoverTypes,
  listReducer,
  listStateFrom,
  type DiscoverQuery,
  type DiscoverType,
  type ListAction,
  type ListState,
} from '@film/domain';
import { useCallback, useReducer, useRef, useState, type FormEvent } from 'react';
import { ResultCard } from './ResultCards';
import { SaveSearch } from './SavedSearches';
import { LoadingState, StateMessage } from './StateViews';

/** The filters a person can set (paging is handled separately). */
export type DiscoverFilters = Pick<
  DiscoverQuery,
  'type' | 'q' | 'group' | 'location' | 'available'
>;
export type DiscoverLoader = (
  filters: DiscoverFilters,
  cursor?: string,
) => Promise<DiscoverPageResult>;

const PAGE_SIZE = 9;

export function toSearchParams(filters: DiscoverFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.type !== 'people') params.set('type', filters.type);
  if (filters.q) params.set('q', filters.q);
  if (filters.type === 'people' && filters.group) params.set('group', filters.group);
  if (filters.location) params.set('location', filters.location);
  if (filters.type === 'people' && filters.available === 'true') params.set('available', 'true');
  return params;
}

export const loadDiscoverPage: DiscoverLoader = async (filters, cursor) => {
  try {
    const params = toSearchParams(filters);
    params.set('type', filters.type);
    params.set('limit', String(PAGE_SIZE));
    if (cursor) params.set('cursor', cursor);
    const response = await fetch(`/api/discover?${params}`);
    return (await response.json()) as DiscoverPageResult;
  } catch {
    return { ok: false };
  }
};

type State = ListState<DiscoverItem, DiscoverFilters>;
type Action = ListAction<DiscoverItem, DiscoverFilters>;
const reducer = (state: State, action: Action) => listReducer(state, action);

/**
 * Discover: search people, projects and organizations. The address bar always
 * reflects the search, so a search can be shared or bookmarked.
 */
export function Discover({
  initialFilters,
  initial,
  load = loadDiscoverPage,
  onNavigate = (query) =>
    window.history.replaceState(null, '', query ? `/discover?${query}` : '/discover'),
}: {
  initialFilters: DiscoverFilters;
  initial: DiscoverPage | null;
  load?: DiscoverLoader;
  onNavigate?: (query: string) => void;
}) {
  const [state, dispatch] = useReducer(reducer, undefined, () =>
    listStateFrom(initialFilters, initial),
  );
  const [text, setText] = useState(initialFilters.q ?? '');
  const [locations, setLocations] = useState<string[]>(initial?.locations ?? []);
  const request = useRef(0);
  const filters = state.query;

  const search = useCallback(
    async (next: DiscoverFilters) => {
      const requestId = (request.current += 1);
      dispatch({ type: 'load', query: next, requestId });
      onNavigate(toSearchParams(next).toString());
      const result = await load(next);
      if (result.ok) setLocations(result.page.locations);
      dispatch(
        result.ok
          ? { type: 'loaded', requestId, page: result.page }
          : { type: 'failed', requestId },
      );
    },
    [load, onNavigate],
  );

  const loadMore = useCallback(async () => {
    if (!state.nextCursor) return;
    const requestId = request.current;
    dispatch({ type: 'more' });
    const result = await load(filters, state.nextCursor);
    dispatch(
      result.ok
        ? { type: 'moreLoaded', requestId, page: result.page }
        : { type: 'moreFailed', requestId },
    );
  }, [filters, load, state.nextCursor]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void search({ ...filters, q: text.trim() || undefined });
  };
  const changeType = (type: DiscoverType) =>
    void search({
      type,
      q: filters.q,
      location: undefined,
      group: undefined,
      available: undefined,
    });
  const hasFilters = Boolean(
    filters.q || filters.group || filters.location || filters.available === 'true',
  );
  const clear = () => {
    setText('');
    void search({ type: filters.type });
  };
  const summary = describeDiscoverQuery(filters);

  return (
    <div className="stack">
      {state.demo ? (
        <p className="banner" role="note">
          Demonstration content. Every person, project and organization shown is fictional.
        </p>
      ) : null}

      <form role="search" aria-label="Search the network" className="search" onSubmit={submit}>
        <label htmlFor="discover-q" className="visually-hidden">
          Search by name, skill, role or title
        </label>
        <input
          id="discover-q"
          type="search"
          className="input"
          placeholder="Search by name, skill, role or title"
          maxLength={80}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <button type="submit" className="button">
          Search
        </button>
      </form>

      <div className="chips" role="group" aria-label="What to search">
        {discoverTypes.map((type) => (
          <button
            key={type.key}
            type="button"
            className="chip"
            aria-pressed={filters.type === type.key}
            onClick={() => changeType(type.key)}
          >
            {type.label}
          </button>
        ))}
      </div>

      <div className="filters" role="group" aria-label="Filters">
        {filters.type === 'people' ? (
          <div className="field">
            <label htmlFor="discover-group">Discipline</label>
            <select
              id="discover-group"
              className="input"
              value={filters.group ?? ''}
              onChange={(event) =>
                void search({
                  ...filters,
                  group: (event.target.value || undefined) as DiscoverFilters['group'],
                })
              }
            >
              <option value="">Any discipline</option>
              {disciplineGroups.map((group) => (
                <option key={group.key} value={group.key}>
                  {group.label}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        <div className="field">
          <label htmlFor="discover-location">Location</label>
          <select
            id="discover-location"
            className="input"
            value={filters.location ?? ''}
            onChange={(event) =>
              void search({ ...filters, location: event.target.value || undefined })
            }
          >
            <option value="">Anywhere</option>
            {locations.map((location) => (
              <option key={location} value={location}>
                {location}
              </option>
            ))}
          </select>
        </div>
        {filters.type === 'people' ? (
          <label className="check">
            <input
              type="checkbox"
              checked={filters.available === 'true'}
              onChange={(event) =>
                void search({ ...filters, available: event.target.checked ? 'true' : undefined })
              }
            />
            <span>Available now</span>
          </label>
        ) : null}
        {hasFilters ? (
          <button type="button" className="button button--secondary" onClick={clear}>
            Clear filters
          </button>
        ) : null}
      </div>

      <p role="status" aria-live="polite" className="muted small">
        {state.status === 'loading'
          ? 'Searching…'
          : state.status === 'ready'
            ? `${summary}: ${state.total} ${state.total === 1 ? 'result' : 'results'}`
            : state.status === 'empty'
              ? `${summary}: no results`
              : ''}
      </p>

      <SaveSearch filters={filters} />

      {state.status === 'loading' ? <LoadingState label="Searching" announce={false} /> : null}

      {state.status === 'error' ? (
        <StateMessage
          tone="error"
          title="We couldn't run that search"
          body="Check your connection and try again. Your filters are still set."
          action={
            <button type="button" className="button" onClick={() => void search(filters)}>
              Try again
            </button>
          }
        />
      ) : null}

      {state.status === 'empty' ? (
        <StateMessage
          title="No matches"
          body={
            hasFilters
              ? 'Try fewer filters, a broader location or a different word.'
              : 'Nothing has been published here yet.'
          }
          action={
            hasFilters ? (
              <button type="button" className="button button--secondary" onClick={clear}>
                Clear filters
              </button>
            ) : undefined
          }
        />
      ) : null}

      {state.status === 'ready' ? (
        <>
          <div className="result-grid" aria-busy={state.more === 'loading'}>
            {state.items.map((item) => (
              <ResultCard key={item.id} item={item} />
            ))}
          </div>
          {state.more === 'error' ? (
            <p role="alert" className="muted">
              We couldn&apos;t load more. The results above are still here.
            </p>
          ) : null}
          {state.nextCursor ? (
            <button
              type="button"
              className="button button--secondary"
              disabled={state.more === 'loading'}
              onClick={() => void loadMore()}
            >
              {state.more === 'loading'
                ? 'Loading…'
                : state.more === 'error'
                  ? 'Try loading more again'
                  : `Show more (${state.total - state.items.length} left)`}
            </button>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
