import type { Metadata } from 'next';
import { StaffQueue } from '../../components/StaffQueue';
import { decideAppeal } from '../../lib/actions';
import { staffApi } from '../../lib/api';

export const metadata: Metadata = { title: 'Appeals' };

export default async function AppealsPage() {
  return (
    <StaffQueue
      queue="appeals"
      title="Appeals"
      intro="Each appeal names who made the original decision. That person can read it but cannot decide it."
      demoNote="Demonstration queue. These appeals and the decisions behind them are fictional, nothing is really reversed, and decisions reset when the API restarts; the audit records are real."
      result={await (await staffApi()).appeals()}
      decide={decideAppeal}
    />
  );
}
