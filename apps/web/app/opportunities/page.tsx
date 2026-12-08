import type { Metadata } from 'next';
import { SectionPage } from '../../components/SectionPage';

export const metadata: Metadata = { title: 'Opportunities' };

export default function OpportunitiesPage() {
  return <SectionPage section="opportunities" />;
}
