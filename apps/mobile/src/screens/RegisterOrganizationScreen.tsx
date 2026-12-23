import {
  checkOrgRegistration,
  emptyOrgRegistration,
  ORG_REGISTRATION_LIMITS,
  organizationKinds,
  orgRegistrationSteps,
  type OrgRegistration,
  type OrgRegistrationField,
} from '@film/domain';
import { useState } from 'react';
import {
  Button,
  Card,
  CheckRow,
  ChoiceField,
  DemoNotice,
  ErrorSummary,
  Heading,
  Screen,
  Text,
  TextField,
} from '../components';

const kinds = organizationKinds.map((kind) => ({ key: kind, label: kind }));

/**
 * A draft registration for an organization. It can be checked but not sent. The
 * draft is held by this screen only: leaving the screen discards it.
 */
export function RegisterOrganizationScreen() {
  const [draft, setDraft] = useState<OrgRegistration>(emptyOrgRegistration);
  const [errors, setErrors] = useState<Partial<Record<OrgRegistrationField, string>>>({});
  const [checked, setChecked] = useState(false);
  const set = <K extends keyof OrgRegistration>(key: K, value: OrgRegistration[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setChecked(false);
  };
  const check = () => {
    const result = checkOrgRegistration(draft);
    setErrors(result.ok ? {} : result.errors);
    setChecked(result.ok);
  };
  return (
    <Screen testID="register-organization" form>
      <DemoNotice text="This is a draft. Nothing is sent to the agency and no organization is created. It is not kept when you leave this screen. Registering opens with member accounts." />
      <Card>
        <Heading level="heading">About the organization</Heading>
        <ErrorSummary errors={errors} />
        <TextField
          label="Organization name"
          value={draft.name}
          maxLength={ORG_REGISTRATION_LIMITS.name}
          error={errors.name}
          onChangeText={(value) => set('name', value)}
        />
        <ChoiceField
          label="Kind of organization"
          options={kinds}
          value={draft.kind}
          onChange={(value) => set('kind', value)}
        />
        <TextField
          label="City"
          value={draft.location}
          maxLength={ORG_REGISTRATION_LIMITS.location}
          error={errors.location}
          onChangeText={(value) => set('location', value)}
        />
        <TextField
          label="Website (optional)"
          help="A full address starting with https://"
          value={draft.website}
          maxLength={ORG_REGISTRATION_LIMITS.website}
          error={errors.website}
          onChangeText={(value) => set('website', value)}
        />
        <TextField
          label="What the organization does"
          help="Shown on its public page. At least 20 characters."
          value={draft.about}
          maxLength={ORG_REGISTRATION_LIMITS.about}
          multiline
          error={errors.about}
          onChangeText={(value) => set('about', value)}
        />
        <TextField
          label="Your role there"
          value={draft.yourRole}
          maxLength={ORG_REGISTRATION_LIMITS.yourRole}
          error={errors.yourRole}
          onChangeText={(value) => set('yourRole', value)}
        />
        <CheckRow
          label="I am authorized to act for this organization."
          checked={draft.authorized}
          error={errors.authorized}
          onChange={(value) => set('authorized', value)}
        />
        <Text variant="small" muted>
          Do not enter bank details, tax numbers or identity documents here.
        </Text>
        <Button label="Check my draft" onPress={check} />
      </Card>
      {checked ? (
        <Card>
          <Heading level="heading">Your draft is complete</Heading>
          <Text testID="register-result">
            Nothing was sent. Registering an organization opens with member accounts.
          </Text>
        </Card>
      ) : null}
      <Card>
        <Heading level="heading">What happens after you register</Heading>
        {orgRegistrationSteps.map((step, index) => (
          <Text key={step.title}>
            {index + 1}. {step.title}. <Text muted>{step.body}</Text>
          </Text>
        ))}
      </Card>
    </Screen>
  );
}
