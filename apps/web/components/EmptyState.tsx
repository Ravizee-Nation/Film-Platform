import type { AppSection } from '@film/ui';
import { SectionIcon } from './icons';

/** A placeholder for a section whose feature has not shipped yet. */
export function EmptyState({
  section,
  title,
  body,
}: {
  section: AppSection['key'];
  title: string;
  body: string;
}) {
  return (
    <div className="card empty-state" data-testid="empty-state">
      <SectionIcon section={section} size={40} />
      <h2>{title}</h2>
      <p className="muted">{body}</p>
    </div>
  );
}
