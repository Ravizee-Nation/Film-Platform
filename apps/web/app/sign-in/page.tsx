import type { Metadata } from 'next';
import { AccountsNotOpen } from '../../components/AccountsNotOpen';

export const metadata: Metadata = { title: 'Sign in' };

export default function Page() {
  return <AccountsNotOpen mode="sign-in" />;
}
