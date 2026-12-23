import { z } from 'zod';

/**
 * Registering an organization: the draft a member prepares before asking the agency
 * to verify it. Validation here is guidance; the server re-validates everything and
 * the agency decides. Registering never grants a verified badge or the right to
 * publish casting calls: both follow verification.
 */

export const organizationKinds = [
  'Production company',
  'Studio',
  'Casting company',
  'Talent agency or management',
  'Music company',
  'Festival or venue',
  'Training or resource provider',
  'Other',
] as const;
export const organizationKindSchema = z.enum(organizationKinds);

export const ORG_REGISTRATION_LIMITS = {
  name: 80,
  location: 60,
  website: 120,
  about: 400,
  yourRole: 60,
} as const;

export const orgRegistrationSchema = z.object({
  version: z.literal(1),
  name: z.string().max(ORG_REGISTRATION_LIMITS.name),
  kind: organizationKindSchema,
  location: z.string().max(ORG_REGISTRATION_LIMITS.location),
  website: z.string().max(ORG_REGISTRATION_LIMITS.website),
  about: z.string().max(ORG_REGISTRATION_LIMITS.about),
  /** The person's job at the organization, in their words. */
  yourRole: z.string().max(ORG_REGISTRATION_LIMITS.yourRole),
  /** "I am authorized to act for this organization." Never pre-ticked. */
  authorized: z.boolean(),
});
export type OrgRegistration = z.infer<typeof orgRegistrationSchema>;

export function emptyOrgRegistration(): OrgRegistration {
  return {
    version: 1,
    name: '',
    kind: 'Production company',
    location: '',
    website: '',
    about: '',
    yourRole: '',
    authorized: false,
  };
}

/** Reads a stored draft defensively: anything unexpected starts a new one. */
export function parseStoredOrgRegistration(value: unknown): OrgRegistration {
  const parsed = orgRegistrationSchema.safeParse(value);
  return parsed.success ? parsed.data : emptyOrgRegistration();
}

/** A public web address: https only, a real host, no credentials in it. */
export function isPublicWebAddress(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' && url.hostname.includes('.') && !url.username && !url.password
    );
  } catch {
    return false;
  }
}

export type OrgRegistrationField =
  'name' | 'location' | 'website' | 'about' | 'yourRole' | 'authorized';

/** Checks a draft before it could be sent. Errors are keyed by field, in form order. */
export function checkOrgRegistration(
  draft: OrgRegistration,
):
  | { ok: true; value: OrgRegistration }
  | { ok: false; errors: Partial<Record<OrgRegistrationField, string>> } {
  const value = {
    ...draft,
    name: draft.name.trim(),
    location: draft.location.trim(),
    website: draft.website.trim(),
    about: draft.about.trim(),
    yourRole: draft.yourRole.trim(),
  };
  const errors: Partial<Record<OrgRegistrationField, string>> = {};
  if (value.name.length < 2) errors.name = 'Enter the organization’s name.';
  if (!value.location) errors.location = 'Enter the city the organization is based in.';
  if (value.website && !isPublicWebAddress(value.website)) {
    errors.website = 'Enter a full web address starting with https://, or leave it empty.';
  }
  if (value.about.length < 20) {
    errors.about = 'Say what the organization does, in at least 20 characters.';
  }
  if (!value.yourRole) errors.yourRole = 'Enter your role at the organization.';
  if (!value.authorized) {
    errors.authorized = 'Confirm that you are authorized to act for this organization.';
  }
  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, value };
}

/** What happens after a registration is sent, in order. */
export const orgRegistrationSteps = [
  {
    title: 'You become the Owner',
    body: 'The workspace opens with you in the Owner seat. It is marked Not verified.',
  },
  {
    title: 'The agency asks for evidence',
    body: 'Proof that the organization exists and that you may act for it, such as a registration document and a work email on its domain.',
  },
  {
    title: 'The agency decides',
    body: 'Verification is decided by agency staff, with a reason, usually within two working days. A refusal can be appealed.',
  },
  {
    title: 'Verified organizations can publish',
    body: 'Until then the organization can only ask for collaborators. Casting calls, jobs and other listings need verification, and each listing is still approved by the agency.',
  },
] as const;

/** What the plan page shows while no plan, price or payment exists. */
export const planFacts = [
  { label: 'Plan', value: 'None. No plans or prices have been set.' },
  { label: 'Payment method', value: 'None on file. The platform cannot take payment.' },
  { label: 'Invoices', value: 'None. Nothing has been charged.' },
] as const;

export const singleSignOnFacts = [
  { label: 'Status', value: 'Off. Not available yet.' },
  {
    label: 'How the team signs in today',
    value: 'Each person uses their own member account and is given a seat by an Owner or Admin.',
  },
  {
    label: 'What it will do',
    value:
      'Let the organization require its own sign-in provider for every seat, and remove a seat when the person leaves the provider.',
  },
] as const;
