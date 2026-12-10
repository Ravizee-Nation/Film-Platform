'use server';

import { reasonSchema, staffRoleSchema, verificationDecisionSchema } from '@film/domain';
import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { PREVIEW_COOKIE, previewEnabled, staffApi } from './api';

/** Preview mode only: choose which staff role to view the admin app as. */
export async function choosePreviewRole(formData: FormData): Promise<void> {
  if (!previewEnabled()) return;
  const jar = await cookies();
  const parsed = staffRoleSchema.safeParse(formData.get('role'));
  if (parsed.success) {
    jar.set(PREVIEW_COOKIE, parsed.data, { httpOnly: true, sameSite: 'strict', path: '/' });
  } else {
    jar.delete(PREVIEW_COOKIE);
  }
  redirect('/');
}

export type DecisionState =
  { status: 'idle' } | { status: 'done'; message: string } | { status: 'error'; message: string };

const failures: Record<string, string> = {
  unauthenticated: 'Your staff session has ended. Sign in again.',
  forbidden: 'Your staff role does not allow this decision.',
  not_found: 'This case no longer exists.',
  conflict: 'Someone has already decided this case. Reload to see the outcome.',
  invalid: 'Give a reason of at least 10 characters.',
  unavailable: 'The decision was not saved. Nothing has changed. Try again.',
};

/** Records an approve or deny decision. The API checks the permission and writes the audit record. */
export async function decideVerificationCase(
  _previous: DecisionState,
  formData: FormData,
): Promise<DecisionState> {
  const parsed = verificationDecisionSchema.safeParse({
    decision: formData.get('decision'),
    reason: formData.get('reason'),
  });
  const id = String(formData.get('caseId') ?? '');
  if (!parsed.success || !id) {
    const reasonOk = reasonSchema.safeParse(formData.get('reason')).success;
    return { status: 'error', message: reasonOk ? 'Choose approve or deny.' : failures.invalid! };
  }
  const result = await (await staffApi()).decideVerification(id, parsed.data);
  if (!result.ok) return { status: 'error', message: failures[result.reason]! };
  revalidatePath('/verification');
  revalidatePath('/');
  revalidatePath('/audit');
  return {
    status: 'done',
    message: `${result.data.organization.name} ${result.data.status}. The decision is in the audit log.`,
  };
}
