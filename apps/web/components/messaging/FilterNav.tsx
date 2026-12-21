import Link from 'next/link';

/** Filters as links, so each view has its own address and works without scripts. */
export function FilterNav({
  label,
  basePath,
  current,
  filters,
}: {
  label: string;
  basePath: string;
  current: string;
  /** The first filter is the default and has no query string. */
  filters: readonly { key: string; label: string; count?: number }[];
}) {
  return (
    <nav aria-label={label}>
      <ul className="chips chips--links">
        {filters.map((filter, index) => (
          <li key={filter.key}>
            <Link
              className="chip"
              href={index === 0 ? basePath : `${basePath}?filter=${filter.key}`}
              aria-current={filter.key === current ? 'page' : undefined}
            >
              {filter.label}
              {filter.count ? ` (${filter.count})` : ''}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
