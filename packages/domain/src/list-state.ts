/**
 * State for any paged, filterable list screen (Discover today; opportunities and
 * admin queues later). Same rules as the feed: stale responses are ignored, a failed
 * "load more" keeps what is on screen. Pure; each app wraps it in useReducer.
 */
export interface ListPage<TItem> {
  items: TItem[];
  nextCursor?: string;
  total?: number;
  demo?: boolean;
}

export interface ListState<TItem, TQuery> {
  query: TQuery;
  status: 'loading' | 'ready' | 'empty' | 'error';
  items: TItem[];
  total: number;
  nextCursor?: string;
  demo: boolean;
  more: 'idle' | 'loading' | 'error';
  requestId: number;
}

export type ListAction<TItem, TQuery> =
  | { type: 'load'; query: TQuery; requestId: number }
  | { type: 'loaded'; requestId: number; page: ListPage<TItem> }
  | { type: 'failed'; requestId: number }
  | { type: 'more' }
  | { type: 'moreLoaded'; requestId: number; page: ListPage<TItem> }
  | { type: 'moreFailed'; requestId: number };

export function initialListState<TItem, TQuery>(query: TQuery): ListState<TItem, TQuery> {
  return { query, status: 'loading', items: [], total: 0, demo: false, more: 'idle', requestId: 0 };
}

/** Builds the starting state from a server-rendered first page (or an error if it failed). */
export function listStateFrom<TItem extends { id: string }, TQuery>(
  query: TQuery,
  page: ListPage<TItem> | null,
): ListState<TItem, TQuery> {
  const start = initialListState<TItem, TQuery>(query);
  if (!page) return { ...start, status: 'error' };
  return listReducer(start, { type: 'loaded', requestId: 0, page });
}

export function listReducer<TItem extends { id: string }, TQuery>(
  state: ListState<TItem, TQuery>,
  action: ListAction<TItem, TQuery>,
): ListState<TItem, TQuery> {
  switch (action.type) {
    case 'load':
      return { ...initialListState<TItem, TQuery>(action.query), requestId: action.requestId };
    case 'loaded':
      if (action.requestId !== state.requestId) return state;
      return {
        ...state,
        status: action.page.items.length === 0 ? 'empty' : 'ready',
        items: action.page.items,
        total: action.page.total ?? action.page.items.length,
        nextCursor: action.page.nextCursor,
        demo: action.page.demo ?? false,
      };
    case 'failed':
      if (action.requestId !== state.requestId) return state;
      return { ...state, status: 'error' };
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
