import { isOnboardingStep, onboardingStepKeys } from '@film/domain';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Onboarding } from '../../../components/onboarding/Onboarding';

export const metadata: Metadata = { title: 'Set up your profile' };
export const dynamicParams = false;

export function generateStaticParams() {
  return onboardingStepKeys.map((step) => ({ step }));
}

export default async function Page({ params }: { params: Promise<{ step: string }> }) {
  const { step } = await params;
  if (!isOnboardingStep(step)) notFound();
  // Keyed by step so one step's error state never carries into the next.
  return <Onboarding key={step} step={step} />;
}
