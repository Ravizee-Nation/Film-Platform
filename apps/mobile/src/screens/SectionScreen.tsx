import { sectionByKey, type AppSection } from '@film/ui';
import type { ReactNode } from 'react';
import { Card, EmptyState, Screen, Text } from '../components';
import { sectionIcons } from '../sections';

/** A top-level section: its summary and, until the feature ships, an empty state. */
export function SectionScreen({
  section,
  children,
}: {
  section: AppSection['key'];
  children?: ReactNode;
}) {
  const { key, summary, empty } = sectionByKey(section);
  return (
    <Screen testID={`section-${key}`}>
      <Text muted>{summary}</Text>
      <Card>
        <EmptyState icon={sectionIcons[key].idle} title={empty.title} body={empty.body} />
      </Card>
      {children}
    </Screen>
  );
}
