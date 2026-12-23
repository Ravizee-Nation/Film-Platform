import type { Metadata } from 'next';
import { AuthPreview } from '../../../components/AuthPreview';

export const metadata: Metadata = { title: 'Creating an account: how it will work' };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ step?: string | string[] }>;
}) {
  const { step } = await searchParams;
  return <AuthPreview journey="register" position={step} />;
}
