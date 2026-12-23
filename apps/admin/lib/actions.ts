'use server';

import {
  accountActionSchema,
  accountStatusLabel,
  announcementDraftSchema,
  appealDecisionSchema,
  partnerStatusDecisionSchema,
  profileReviewDecisionSchema,
  staffCaseStatusLabel,
  supportDecisionSchema,
  listingDecisionSchema,
  listingDecisions,
  reasonSchema,
  reportDecisionSchema,
  reportDecisions,
  rightsComplaintStatusLabels,
  rightsDecisionSchema,
  seatRemovalSchema,
  staffRoleSchema,
  submissionFlagDecisionSchema,
  submissionFlagStatusLabels,
  verificationDecisionSchema,
} from '@film/domain';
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

type Refusal = Extract<
  Awaited<ReturnType<Awaited<ReturnType<typeof staffApi>>['me']>>,
  { ok: false }
>;

const failures: Record<string, string> = {
  unauthenticated: 'Your staff session has ended. Sign in again.',
  forbidden: 'Your staff role does not allow this decision.',
  not_found: 'This case no longer exists.',
  conflict: 'Someone has already decided this case. Reload to see the outcome.',
  invalid: 'Give a reason of at least 10 characters.',
  unavailable: 'The decision was not saved. Nothing has changed. Try again.',
};

/** More exact wording for refusals the API explains. Anything else keeps the general message. */
const details: Record<string, string> = {
  statement_unconfirmed:
    'The complainant has not confirmed their statement, so the item cannot be taken down on this complaint. Nothing has changed.',
  only_owner: 'This is the only owner seat, so it cannot be removed. Nothing has changed.',
  same_reviewer:
    'You made the decision under appeal, so someone else must decide this appeal. Nothing has changed, and the attempt was recorded.',
  organization_unverified:
    'This organization is not verified yet, so the listing cannot be approved. Nothing has changed.',
};

const refusal = (failure: Refusal): DecisionState => ({
  status: 'error',
  message: (failure.detail && details[failure.detail]) || failures[failure.reason]!,
});

type Parsed<T> = { ok: true; id: string; body: T } | { ok: false; state: DecisionState };

function parseDecision<T>(
  formData: FormData,
  schema: { safeParse: (value: unknown) => { success: true; data: T } | { success: false } },
  choose: string,
  key: 'decision' | 'action' | 'seatId' = 'decision',
): Parsed<T> {
  const parsed = schema.safeParse({
    [key]: formData.get('decision'),
    reason: formData.get('reason'),
  });
  const id = String(formData.get('caseId') ?? '');
  if (parsed.success && id) return { ok: true, id, body: parsed.data };
  const reasonOk = reasonSchema.safeParse(formData.get('reason')).success;
  return {
    ok: false,
    state: { status: 'error', message: reasonOk ? choose : failures.invalid! },
  };
}

function refresh(path: string): void {
  revalidatePath(path);
  revalidatePath('/');
  revalidatePath('/audit');
}

/** Records an approve or deny decision. The API checks the permission and writes the audit record. */
export async function decideVerificationCase(
  _previous: DecisionState,
  formData: FormData,
): Promise<DecisionState> {
  const input = parseDecision(formData, verificationDecisionSchema, 'Choose approve or deny.');
  if (!input.ok) return input.state;
  const result = await (await staffApi()).decideVerification(input.id, input.body);
  if (!result.ok) return refusal(result);
  refresh('/verification');
  refresh('/listings');
  return {
    status: 'done',
    message: `${result.data.organization.name} ${result.data.status}. The decision is in the audit log.`,
  };
}

/** Records a listing decision: approve, send back for changes, or reject. */
export async function decideListingReview(
  _previous: DecisionState,
  formData: FormData,
): Promise<DecisionState> {
  const input = parseDecision(formData, listingDecisionSchema, 'Choose a decision.');
  if (!input.ok) return input.state;
  const result = await (await staffApi()).decideListingReview(input.id, input.body);
  if (!result.ok) return refusal(result);
  refresh('/listings');
  const outcome = listingDecisions.find((item) => item.key === input.body.decision)!.outcome;
  return {
    status: 'done',
    message: `"${result.data.listing.title}" ${outcome}. The decision is in the audit log.`,
  };
}

/** Records a moderation decision on a reported item: no action, or remove the content. */
export async function decideContentReport(
  _previous: DecisionState,
  formData: FormData,
): Promise<DecisionState> {
  const input = parseDecision(formData, reportDecisionSchema, 'Choose a decision.');
  if (!input.ok) return input.state;
  const result = await (await staffApi()).decideContentReport(input.id, input.body);
  if (!result.ok) return refusal(result);
  refresh('/reports');
  const outcome = reportDecisions.find((item) => item.key === input.body.decision)!.outcome;
  return {
    status: 'done',
    message: `${result.data.subject.label} ${outcome}. The decision is in the audit log.`,
  };
}

/** Restricts, suspends or reinstates a member account. The form sends the person's id. */
export async function actOnPerson(
  _previous: DecisionState,
  formData: FormData,
): Promise<DecisionState> {
  const input = parseDecision(formData, accountActionSchema, 'Choose an action.', 'action');
  if (!input.ok) return input.state;
  const result = await (await staffApi()).actOnPerson(input.id, input.body);
  if (!result.ok) {
    return result.reason === 'conflict'
      ? {
          status: 'error',
          message: 'That action no longer applies to this account. Reload to see its standing.',
        }
      : refusal(result);
  }
  refresh(`/people/${input.id}`);
  refresh('/people');
  return {
    status: 'done',
    message: `${result.data.name} is now ${accountStatusLabel(result.data.status).toLowerCase()}. The action is in the audit log.`,
  };
}

/** Ends a recipient's access to a submitted work, or closes the flag with no action. */
export async function decideSubmissionFlag(
  _previous: DecisionState,
  formData: FormData,
): Promise<DecisionState> {
  const input = parseDecision(formData, submissionFlagDecisionSchema, 'Choose a decision.');
  if (!input.ok) return input.state;
  const result = await (await staffApi()).decideSubmissionFlag(input.id, input.body);
  if (!result.ok) return refusal(result);
  refresh('/submissions');
  return {
    status: 'done',
    message: `"${result.data.submission.title}": ${submissionFlagStatusLabels[result.data.status].toLowerCase()}. The decision is in the audit log.`,
  };
}

/** Takes one person's seat in a partner organization away. The form sends the organization's id. */
export async function removePartnerSeat(
  _previous: DecisionState,
  formData: FormData,
): Promise<DecisionState> {
  const input = parseDecision(formData, seatRemovalSchema, 'Choose a seat.', 'seatId');
  if (!input.ok) return input.state;
  const result = await (await staffApi()).removePartnerSeat(input.id, input.body);
  if (!result.ok) {
    return result.reason === 'conflict' && result.detail !== 'only_owner'
      ? { status: 'error', message: 'That seat has already been removed. Reload to see the seats.' }
      : refusal(result);
  }
  refresh(`/seats/${input.id}`);
  refresh('/seats');
  const seat = result.data.seats.find((candidate) => candidate.id === input.body.seatId);
  return {
    status: 'done',
    message: `${seat?.name ?? 'The seat'} no longer holds a seat in ${result.data.name}. The removal is in the audit log.`,
  };
}

/** Records a decision on a rights complaint: take down, ask for more, or reject. */
export async function decideRightsComplaint(
  _previous: DecisionState,
  formData: FormData,
): Promise<DecisionState> {
  const input = parseDecision(formData, rightsDecisionSchema, 'Choose a decision.');
  if (!input.ok) return input.state;
  const result = await (await staffApi()).decideRightsComplaint(input.id, input.body);
  if (!result.ok) return refusal(result);
  refresh('/rights');
  return {
    status: 'done',
    message: `${result.data.subject.label}: ${rightsComplaintStatusLabels[result.data.status].toLowerCase()}. The decision is in the audit log.`,
  };
}

const staffCasePaths = {
  profiles: '/profiles',
  support: '/support',
  appeals: '/appeals',
  partner_status: '/partner-status',
} as const;

async function decideStaffCase(
  formData: FormData,
  queue: keyof typeof staffCasePaths,
): Promise<DecisionState> {
  const api = await staffApi();
  const send = async <T>(
    schema: Parameters<typeof parseDecision<T>>[1],
    call: (id: string, body: T) => ReturnType<typeof api.decideProfileReview>,
  ) => {
    const input = parseDecision(formData, schema, 'Choose a decision.');
    return input.ok ? call(input.id, input.body) : input.state;
  };
  const result =
    queue === 'profiles'
      ? await send(profileReviewDecisionSchema, api.decideProfileReview)
      : queue === 'support'
        ? await send(supportDecisionSchema, api.decideSupportRequest)
        : queue === 'appeals'
          ? await send(appealDecisionSchema, api.decideAppeal)
          : await send(partnerStatusDecisionSchema, api.decidePartnerStatusRequest);
  if ('status' in result) return result;
  if (!result.ok) return refusal(result);
  refresh(staffCasePaths[queue]);
  return {
    status: 'done',
    message: `${result.data.title}: ${staffCaseStatusLabel(result.data.status).toLowerCase()}. The decision is in the audit log.`,
  };
}

/** Upholds or reverses a staff decision under appeal. */
export async function decideAppeal(
  _previous: DecisionState,
  formData: FormData,
): Promise<DecisionState> {
  return decideStaffCase(formData, 'appeals');
}

/** Records a decision on a request for partner status. */
export async function decidePartnerStatusRequest(
  _previous: DecisionState,
  formData: FormData,
): Promise<DecisionState> {
  return decideStaffCase(formData, 'partner_status');
}

/** Records a decision on a flagged profile. */
export async function decideProfileReview(
  _previous: DecisionState,
  formData: FormData,
): Promise<DecisionState> {
  return decideStaffCase(formData, 'profiles');
}

/** Records the outcome of a support request. */
export async function decideSupportRequest(
  _previous: DecisionState,
  formData: FormData,
): Promise<DecisionState> {
  return decideStaffCase(formData, 'support');
}

/** Saves a new announcement as a draft. Nothing is published. */
export async function draftAnnouncement(
  _previous: DecisionState,
  formData: FormData,
): Promise<DecisionState> {
  const parsed = announcementDraftSchema.safeParse({
    title: formData.get('title'),
    body: formData.get('body'),
    audience: formData.get('audience'),
  });
  if (!parsed.success) {
    return {
      status: 'error',
      message: 'Give a title of at least 5 characters, a message of at least 20, and an audience.',
    };
  }
  const result = await (await staffApi()).draftAnnouncement(parsed.data);
  if (!result.ok) return refusal(result);
  refresh('/announcements');
  return {
    status: 'done',
    message: `"${result.data.title}" saved as a draft. It is not published.`,
  };
}

/** Publishes a draft announcement. */
export async function publishAnnouncement(
  _previous: DecisionState,
  formData: FormData,
): Promise<DecisionState> {
  const result = await (await staffApi()).publishAnnouncement(String(formData.get('caseId') ?? ''));
  if (!result.ok) {
    return result.reason === 'conflict'
      ? { status: 'error', message: 'This announcement is no longer a draft. Reload to see it.' }
      : refusal(result);
  }
  refresh('/announcements');
  return { status: 'done', message: `"${result.data.title}" published. It is in the audit log.` };
}

/** Withdraws a published announcement, with a reason. */
export async function withdrawAnnouncement(
  _previous: DecisionState,
  formData: FormData,
): Promise<DecisionState> {
  const reason = reasonSchema.safeParse(formData.get('reason'));
  if (!reason.success) return { status: 'error', message: failures.invalid! };
  const result = await (
    await staffApi()
  ).withdrawAnnouncement(String(formData.get('caseId') ?? ''), { reason: reason.data });
  if (!result.ok) {
    return result.reason === 'conflict'
      ? { status: 'error', message: 'This announcement is not published. Reload to see it.' }
      : refusal(result);
  }
  refresh('/announcements');
  return { status: 'done', message: `"${result.data.title}" withdrawn. It is in the audit log.` };
}
