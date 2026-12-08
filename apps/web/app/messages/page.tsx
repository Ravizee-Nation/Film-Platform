import type { Metadata } from 'next';
import { SectionPage } from '../../components/SectionPage';

export const metadata: Metadata = { title: 'Messages' };

export default function MessagesPage() {
  return <SectionPage section="messages" />;
}
