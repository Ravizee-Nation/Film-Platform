import type { FeedFilterKey, FeedItem, FeedResponse } from './feed';

/**
 * Feed screen state, shared by web and mobile so both handle loading, empty,
 * error, pagination and filter changes identically. Pure: each app wraps it in
 * useReducer and performs the fetches.
 */
export type FeedStatus = 'loading' | 'ready' | 'empty' | 'error';

export interface FeedState {
  filter: FeedFilterKey;
  status: FeedStatus;
  items: FeedItem[];
  nextCursor?: string;
  demo: boolean;
  /** Loading or failure of "load more", kept separate so loaded items stay visible. */
  more: 'idle' | 'loading' | 'error';
  /** Ignores responses that arrive after the filter changed. */
  requestId: number;
}

export type FeedAction =
  | { type: 'load'; filter: FeedFilterKey; requestId: number }
  /** Refresh in place: keeps the items on screen while a new first page loads. */
  | { type: 'refresh'; requestId: number }
  | { type: 'loaded'; requestId: number; page: FeedResponse }
  | { type: 'failed'; requestId: number }
  | { type: 'more' }
  | { type: 'moreLoaded'; requestId: number; page: FeedResponse }
  | { type: 'moreFailed'; requestId: number };

export const initialFeedState: FeedState = {
  filter: 'all',
  status: 'loading',
  items: [],
  demo: false,
  more: 'idle',
  requestId: 0,
};

export function feedReducer(state: FeedState, action: FeedAction): FeedState {
  switch (action.type) {
    case 'load':
      return {
        ...initialFeedState,
        filter: action.filter,
        requestId: action.requestId,
      };
    case 'refresh':
      return { ...state, requestId: action.requestId, more: 'idle' };
    case 'loaded':
      if (action.requestId !== state.requestId) return state;
      return {
        ...state,
        status: action.page.items.length === 0 ? 'empty' : 'ready',
        items: action.page.items,
        nextCursor: action.page.nextCursor,
        demo: action.page.demo,
      };
    case 'failed':
      if (action.requestId !== state.requestId) return state;
      // A failed refresh keeps what is already on screen.
      return state.status === 'ready' ? state : { ...state, status: 'error' };
    case 'more':
      if (state.status !== 'ready' || !state.nextCursor || state.more === 'loading') return state;
      return { ...state, more: 'loading' };
    case 'moreLoaded': {
      if (action.requestId !== state.requestId) return state;
      const known = new Set(state.items.map((item) => item.id));
      return {
        ...state,
        items: [...state.items, ...action.page.items.filter((item) => !known.has(item.id))],
        nextCursor: action.page.nextCursor,
        more: 'idle',
      };
    }
    case 'moreFailed':
      if (action.requestId !== state.requestId) return state;
      return { ...state, more: 'error' };
  }
}

/** "5m", "3h", "2d", then a short date. Never negative; future times read "now". */
export function formatRelativeTime(iso: string, now: Date): string {
  const minutes = Math.floor((now.getTime() - Date.parse(iso)) / 60_000);
  if (!Number.isFinite(minutes) || minutes < 1) return 'now';
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

/** "2:04" for media length in seconds. */
export function formatDuration(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/** Initials for an avatar placeholder: "Amara Okafor" -> "AO". */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return (
    (words[0]?.[0] ?? '') + (words.length > 1 ? (words.at(-1)?.[0] ?? '') : '')
  ).toUpperCase();
}
