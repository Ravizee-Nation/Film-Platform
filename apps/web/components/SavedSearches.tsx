'use client';

import {
  addSavedSearch,
  canSaveSearch,
  formatDate,
  isSearchSaved,
  parseSavedSearches,
  removeSavedSearch,
  SAVED_SEARCHES_MAX,
  savedSearchHref,
  savedSearchLabel,
  type SavedSearch,
  type SearchFilters,
} from '@film/domain';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { browserSavedSearchStorage, type SavedSearchStorage } from '../lib/saved-searches-storage';
import { StateMessage } from './StateViews';

const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `s-${Date.now()}-${Math.round(Math.random() * 1e6)}`;

function useSavedSearches(storage: SavedSearchStorage) {
  // Null until the browser's storage has been read, so the server and first render agree.
  const [saved, setSaved] = useState<SavedSearch[] | null>(null);
  useEffect(() => {
    setSaved(parseSavedSearches(storage.read()));
  }, [storage]);
  const update = (next: SavedSearch[]) => {
    setSaved(next);
    storage.write(next);
  };
  return [saved, update] as const;
}

/** On Discover: save the current search to this browser, and reach the saved list. */
export function SaveSearch({
  filters,
  storage = browserSavedSearchStorage,
  now = () => new Date(),
}: {
  filters: SearchFilters;
  storage?: SavedSearchStorage;
  now?: () => Date;
}) {
  const [saved, update] = useSavedSearches(storage);
  const [message, setMessage] = useState('');
  if (saved === null) return null;
  const already = isSearchSaved(saved, filters);
  const full = saved.length >= SAVED_SEARCHES_MAX;
  return (
    <div className="actions">
      {canSaveSearch(filters) ? (
        <button
          type="button"
          className="button button--secondary"
          disabled={already || full}
          onClick={() => {
            update(addSavedSearch(saved, filters, newId(), now()));
            setMessage(`Saved “${savedSearchLabel(filters)}” in this browser.`);
          }}
        >
          {already ? 'Search saved' : 'Save this search'}
        </button>
      ) : null}
      <Link href="/discover/saved">Saved searches ({saved.length})</Link>
      <span aria-live="polite" data-testid="save-search-message" className="muted small">
        {full && !already
          ? `You can keep ${SAVED_SEARCHES_MAX} searches. Remove one to save another.`
          : message}
      </span>
    </div>
  );
}

/** The saved list: run a search again, or remove it. */
export function SavedSearches({
  storage = browserSavedSearchStorage,
}: {
  storage?: SavedSearchStorage;
}) {
  const [saved, update] = useSavedSearches(storage);
  const [message, setMessage] = useState('');
  if (saved === null) return null;
  return (
    <div className="stack">
      <p className="banner" role="note">
        Saved searches are kept in this browser only. Nothing is sent, they do not follow you to
        another device, and no alert is raised when new results appear.
      </p>
      <p role="status" className="muted small">
        {message}
      </p>
      {saved.length === 0 ? (
        <StateMessage
          title="No saved searches"
          body="Run a search in Discover, then choose Save this search."
          action={
            <Link className="button button--secondary" href="/discover">
              Go to Discover
            </Link>
          }
        />
      ) : (
        <ul className="rows" aria-label="Saved searches">
          {saved.map((search) => (
            <li key={search.id} className="card row">
              <div className="row__head">
                <Link className="row__title" href={savedSearchHref(search)}>
                  {savedSearchLabel(search)}
                </Link>
              </div>
              <p className="muted small">Saved {formatDate(search.savedAt.slice(0, 10))}</p>
              <div className="actions">
                <button
                  type="button"
                  className="button button--secondary"
                  aria-label={`Remove saved search: ${savedSearchLabel(search)}`}
                  onClick={() => {
                    update(removeSavedSearch(saved, search.id));
                    setMessage(`Removed “${savedSearchLabel(search)}”.`);
                  }}
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
