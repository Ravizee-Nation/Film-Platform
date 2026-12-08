import { appSections } from '@film/ui';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SectionPage } from './SectionPage';

describe('SectionPage', () => {
  it.each(appSections.map((section) => [section.label, section] as const))(
    '%s: one h1, the summary and an empty state with its own heading',
    (_label, section) => {
      render(<SectionPage section={section.key} />);
      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
      expect(screen.getByRole('heading', { level: 1, name: section.label })).toBeInTheDocument();
      expect(screen.getByText(section.summary)).toBeInTheDocument();
      expect(
        screen.getByRole('heading', { level: 2, name: section.empty.title }),
      ).toBeInTheDocument();
    },
  );
});
