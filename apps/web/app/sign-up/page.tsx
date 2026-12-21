import type { Metadata } from 'next';
import { AccountsNotOpen } from '../../components/AccountsNotOpen';

export const metadata: Metadata = { title: 'Create an account' };

export default function Page() {
  return <AccountsNotOpen mode="sign-up" />;
}
