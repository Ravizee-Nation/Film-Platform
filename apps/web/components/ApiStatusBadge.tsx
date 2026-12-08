import type { ApiStatus } from '../lib/api';

export function ApiStatusBadge({ status }: { status: ApiStatus }) {
  const ok = status === 'ok';
  return (
    <p
      role="status"
      aria-live="polite"
      className={ok ? 'status status--ok' : 'status status--down'}
    >
      API: {ok ? 'ok' : 'unavailable'}
    </p>
  );
}
