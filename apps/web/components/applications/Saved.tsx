'use client';

import type { OpportunityResult, OpportunitySummary } from '@film/contracts';
import { parseSavedListings, toggleSavedListing } from '@film/domain';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { browserSavedStorage, type SavedStorage } from '../../lib/saved-storage';
import { OpportunityCard } from '../OpportunityCard';
import { StateMessage } from '../StateViews';

/** The saved list on this device: read after the first render, written on every change. */
export function useSavedListings(storage: SavedStorage = browserSavedStorage) {
  const [saved, setSaved] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    setSaved(parseSavedListings(storage.read()));
    setLoaded(true);
  }, [storage]);
  const toggle = useCallback(
    (id: string) =>
      setSaved((current) => {
        const next = toggleSavedListing(current, id);
        storage.write(next);
        return next;
      }),
    [storage],
  );
  return { saved, loaded, toggle };
}

/** Save or unsave one listing. A toggle button, so its state is announced. */
export function SaveListingButton({
  id,
  title,
  storage,
}: {
  id: string;
  title: string;
  storage?: SavedStorage;
}) {
  const { saved, loaded, toggle } = useSavedListings(storage);
  const isSaved = saved.includes(id);
  return (
    <div className="stack stack--tight">
      <div>
        <button
          type="button"
          className="button button--secondary"
          aria-pressed={isSaved}
          aria-label={`Save ${title}`}
          disabled={!loaded}
          onClick={() => toggle(id)}
        >
          {isSaved ? 'Saved' : 'Save for later'}
        </button>
      </div>
      <p className="muted small" role="status">
        {isSaved ? (
          <>
            Saved on this device. <Link href="/opportunities/saved">See saved opportunities</Link>
          </>
        ) : (
          'Saved listings are kept on this device until member accounts exist.'
        )}
      </p>
    </div>
  );
}

export type ListingLoader = (id: string) => Promise<OpportunityResult>;

const loadListing: ListingLoader = async (id) => {
  try {
    const response = await fetch(`/api/opportunities/${encodeURIComponent(id)}`);
    return (await response.json()) as OpportunityResult;
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
};

type Loaded =
  | { status: 'loading' }
  | { status: 'ready'; listings: OpportunitySummary[]; gone: number }
  | { status: 'error' };

/** The saved listings, loaded fresh so deadlines and status are current. */
export function SavedListings({
  storage,
  load = loadListing,
  now,
}: {
  storage?: SavedStorage;
  load?: ListingLoader;
  now: string;
}) {
  const { saved, loaded, toggle } = useSavedListings(storage);
  const [state, setState] = useState<Loaded>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const key = saved.join(',');

  useEffect(() => {
    if (!loaded) return;
    let current = true;
    const ids = key ? key.split(',') : [];
    void Promise.all(ids.map((id) => load(id))).then((results) => {
      if (!current) return;
      if (results.some((result) => !result.ok && result.reason === 'unavailable')) {
        setState({ status: 'error' });
        return;
      }
      const listings = results.flatMap((result) => (result.ok ? [result.opportunity] : []));
      setState({ status: 'ready', listings, gone: results.length - listings.length });
    });
    return () => {
      current = false;
    };
  }, [key, loaded, load, attempt]);

  if (state.status === 'loading') {
    return (
      <p role="status" className="muted">
        Loading your saved opportunities…
      </p>
    );
  }
  if (state.status === 'error') {
    return (
      <StateMessage
        tone="error"
        title="We couldn't load your saved opportunities"
        body="Your list is still saved on this device."
        action={
          <button
            type="button"
            className="button"
            onClick={() => {
              setState({ status: 'loading' });
              setAttempt((value) => value + 1);
            }}
          >
            Try again
          </button>
        }
      />
    );
  }
  if (state.listings.length === 0 && state.gone === 0) {
    return (
      <StateMessage
        title="Nothing saved yet"
        body="Open an opportunity and choose “Save for later” to keep it here."
        action={
          <Link className="button button--secondary" href="/opportunities">
            Browse opportunities
          </Link>
        }
      />
    );
  }
  return (
    <div className="stack">
      {state.gone > 0 ? (
        <p className="banner" role="note">
          {state.gone === 1
            ? '1 saved listing is no longer available.'
            : `${state.gone} saved listings are no longer available.`}
        </p>
      ) : null}
      <ul className="rows" aria-label="Saved opportunities">
        {state.listings.map((listing) => (
          <li key={listing.id} className="stack stack--tight">
            <OpportunityCard listing={listing} now={new Date(now)} />
            <div>
              <button
                type="button"
                className="button button--secondary"
                aria-label={`Remove ${listing.title} from saved`}
                onClick={() => toggle(listing.id)}
              >
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
