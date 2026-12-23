import type { Metadata } from 'next';
import { AuthPreview } from '../../../components/AuthPreview';

export const metadata: Metadata = { title: 'Signing in: how it will work' };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ step?: string | string[] }>;
}) {
  const { step } = await searchParams;
  return <AuthPreview journey="sign-in" position={step} />;
}
