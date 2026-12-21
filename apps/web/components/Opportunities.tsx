'use client';

import type { OpportunityList, OpportunityListResult, OpportunitySummary } from '@film/contracts';
import {
  describeOpportunityQuery,
  disciplineGroups,
  listReducer,
  listStateFrom,
  opportunityCategories,
  type ListAction,
  type ListState,
  type OpportunityCategoryKey,
  type OpportunityQuery,
} from '@film/domain';
import { useCallback, useReducer, useRef, useState, type FormEvent } from 'react';
import { OPPORTUNITY_PAGE_SIZE } from '../lib/opportunity-filters';
import { OpportunityCard } from './OpportunityCard';
import { LoadingState, StateMessage } from './StateViews';

/** The filters a person can set (paging is handled separately). */
export type OpportunityFilters = Pick<
  OpportunityQuery,
  'category' | 'q' | 'group' | 'location' | 'paid'
>;
export type OpportunityLoader = (
  filters: OpportunityFilters,
  cursor?: string,
) => Promise<OpportunityListResult>;

export function toOpportunityParams(filters: OpportunityFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.category !== 'all') params.set('category', filters.category);
  if (filters.q) params.set('q', filters.q);
  if (filters.group) params.set('group', filters.group);
  if (filters.location) params.set('location', filters.location);
  if (filters.paid === 'true') params.set('paid', 'true');
  return params;
}

export const loadOpportunities: OpportunityLoader = async (filters, cursor) => {
  try {
    const params = toOpportunityParams(filters);
    params.set('limit', String(OPPORTUNITY_PAGE_SIZE));
    if (cursor) params.set('cursor', cursor);
    const response = await fetch(`/api/opportunities?${params}`);
    return (await response.json()) as OpportunityListResult;
  } catch {
    return { ok: false };
  }
};

type State = ListState<OpportunitySummary, OpportunityFilters>;
type Action = ListAction<OpportunitySummary, OpportunityFilters>;
const reducer = (state: State, action: Action) => listReducer(state, action);

/**
 * Opportunities: browse casting calls, jobs, calls for work, programmes and events.
 * The address bar always reflects the filters, so a search can be shared or bookmarked.
 */
export function Opportunities({
  initialFilters,
  initial,
  now,
  load = loadOpportunities,
  onNavigate = (query) =>
    window.history.replaceState(null, '', query ? `/opportunities?${query}` : '/opportunities'),
}: {
  initialFilters: OpportunityFilters;
  initial: OpportunityList | null;
  /** The time the page was rendered, as an ISO string (keeps server and browser in step). */
  now: string;
  load?: OpportunityLoader;
  onNavigate?: (query: string) => void;
}) {
  const [state, dispatch] = useReducer(reducer, undefined, () =>
    listStateFrom(initialFilters, initial),
  );
  const [text, setText] = useState(initialFilters.q ?? '');
  const [locations, setLocations] = useState<string[]>(initial?.locations ?? []);
  const request = useRef(0);
  const filters = state.query;
  const renderedAt = new Date(now);

  const search = useCallback(
    async (next: OpportunityFilters) => {
      const requestId = (request.current += 1);
      dispatch({ type: 'load', query: next, requestId });
      onNavigate(toOpportunityParams(next).toString());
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
  const hasFilters = Boolean(
    filters.q || filters.group || filters.location || filters.paid === 'true',
  );
  const clear = () => {
    setText('');
    void search({ category: filters.category });
  };
  const summary = describeOpportunityQuery(filters);

  return (
    <div className="stack">
      {state.demo ? (
        <p className="banner" role="note">
          Demonstration content. Every listing and organization shown is fictional, and nothing here
          can be applied for.
        </p>
      ) : null}

      <form role="search" aria-label="Search opportunities" className="search" onSubmit={submit}>
        <label htmlFor="opportunity-q" className="visually-hidden">
          Search by title, organization or role
        </label>
        <input
          id="opportunity-q"
          type="search"
          className="input"
          placeholder="Search by title, organization or role"
          maxLength={80}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <button type="submit" className="button">
          Search
        </button>
      </form>

      <div className="chips" role="group" aria-label="Type of opportunity">
        {opportunityCategories.map((category) => (
          <button
            key={category.key}
            type="button"
            className="chip"
            aria-pressed={filters.category === category.key}
            onClick={() =>
              void search({ ...filters, category: category.key as OpportunityCategoryKey })
            }
          >
            {category.label}
          </button>
        ))}
      </div>

      <div className="filters" role="group" aria-label="Filters">
        <div className="field">
          <label htmlFor="opportunity-group">For</label>
          <select
            id="opportunity-group"
            className="input"
            value={filters.group ?? ''}
            onChange={(event) =>
              void search({
                ...filters,
                group: (event.target.value || undefined) as OpportunityFilters['group'],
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
        <div className="field">
          <label htmlFor="opportunity-location">Location</label>
          <select
            id="opportunity-location"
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
        <label className="check">
          <input
            type="checkbox"
            checked={filters.paid === 'true'}
            onChange={(event) =>
              void search({ ...filters, paid: event.target.checked ? 'true' : undefined })
            }
          />
          <span>Paid only</span>
        </label>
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
            ? `${summary}: ${state.total} ${state.total === 1 ? 'listing' : 'listings'}`
            : state.status === 'empty'
              ? `${summary}: no listings`
              : ''}
      </p>

      {state.status === 'loading' ? <LoadingState label="Searching" announce={false} /> : null}

      {state.status === 'error' ? (
        <StateMessage
          tone="error"
          title="We couldn't load opportunities"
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
          title="No listings match"
          body={
            hasFilters || filters.category !== 'all'
              ? 'Try another type, fewer filters or a different word.'
              : 'Nothing has been published here yet.'
          }
          action={
            hasFilters || filters.category !== 'all' ? (
              <button
                type="button"
                className="button button--secondary"
                onClick={() => {
                  setText('');
                  void search({ category: 'all' });
                }}
              >
                Show all opportunities
              </button>
            ) : undefined
          }
        />
      ) : null}

      {state.status === 'ready' ? (
        <>
          <div className="result-grid" aria-busy={state.more === 'loading'}>
            {state.items.map((listing) => (
              <OpportunityCard key={listing.id} listing={listing} now={renderedAt} />
            ))}
          </div>
          {state.more === 'error' ? (
            <p role="alert" className="muted">
              We couldn&apos;t load more. The listings above are still here.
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
