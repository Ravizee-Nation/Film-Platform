import type { Metadata } from 'next';
import { SectionPage } from '../../components/SectionPage';

export const metadata: Metadata = { title: 'Discover' };

export default function DiscoverPage() {
  return <SectionPage section="discover" />;
}
