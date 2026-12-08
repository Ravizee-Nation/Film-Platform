import { sectionByKey, type AppSection } from '@film/ui';
import type { ReactNode } from 'react';
import { EmptyState } from './EmptyState';

/** A top-level section: heading, summary and, until the feature ships, an empty state. */
export function SectionPage({
  section,
  children,
}: {
  section: AppSection['key'];
  children?: ReactNode;
}) {
  const { key, label, summary, empty } = sectionByKey(section);
  return (
    <>
      <header className="page-header">
        <h1>{label}</h1>
        <p className="muted">{summary}</p>
      </header>
      <EmptyState section={key} title={empty.title} body={empty.body} />
      {children}
    </>
  );
}
