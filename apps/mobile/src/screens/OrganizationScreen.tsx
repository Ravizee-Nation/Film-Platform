import { formatDate } from '@film/domain';
import { useCallback } from 'react';
import {
  Button,
  Card,
  DemoNotice,
  Heading,
  LoadingState,
  Pill,
  Screen,
  StateMessage,
  Text,
} from '../components';
import { loadOrganization, type OrganizationLoader } from '../directory';
import { useLoaded } from '../messaging';

/** A public organization page: what it is, whether it is verified, and what is open. */
export function OrganizationScreen({
  id,
  load = loadOrganization,
  onBack,
  onOpenListing,
  onOpenProject,
}: {
  id: string;
  load?: OrganizationLoader;
  onBack: () => void;
  onOpenListing: (id: string) => void;
  onOpenProject: (id: string) => void;
}) {
  const { state, reload } = useLoaded(useCallback(() => load(id), [id, load]));

  if (state.status === 'loading') {
    return (
      <Screen>
        <LoadingState label="Loading organization" count={2} />
      </Screen>
    );
  }
  if (state.status === 'not_found') {
    return (
      <Screen>
        <StateMessage
          title="This organization isn't available"
          body="It may have been removed."
          action={<Button variant="secondary" label="Back to Discover" onPress={onBack} />}
        />
      </Screen>
    );
  }
  if (state.status === 'unavailable') {
    return (
      <Screen>
        <StateMessage
          tone="error"
          title="We couldn't load this organization"
          body="Check your connection and try again."
          action={<Button label="Try again" onPress={() => void reload()} />}
        />
      </Screen>
    );
  }

  const organization = state.value.organization;
  return (
    <Screen testID="organization">
      {organization.synthetic ? (
        <DemoNotice text="Demonstration organization. This organization and its listings are fictional." />
      ) : null}
      <Card>
        <Heading level="title">{organization.name}</Heading>
        <Text muted>{[organization.kind, organization.location].filter(Boolean).join(' · ')}</Text>
        <Pill label={organization.verified ? '✓ Verified partner' : 'Not yet verified'} />
        <Text variant="small" muted>
          {organization.verified
            ? 'The agency has checked that this organization is who it says it is.'
            : 'The agency has not yet checked this organization. Unverified organizations can only ask for collaborators.'}
        </Text>
        <Text>{organization.about}</Text>
      </Card>

      <Card>
        <Heading level="heading">Open opportunities</Heading>
        {organization.listings.length === 0 ? (
          <Text muted>Nothing is open at the moment.</Text>
        ) : null}
        {organization.listings.map((listing) => (
          <Button
            key={listing.id}
            variant="secondary"
            label={listing.title}
            accessibilityHint={`${listing.kind}${listing.deadline ? `, closes ${formatDate(listing.deadline)}` : ''}`}
            onPress={() => onOpenListing(listing.id)}
          />
        ))}
      </Card>

      {organization.projects.length > 0 ? (
        <Card>
          <Heading level="heading">Projects</Heading>
          {organization.projects.map((project) => (
            <Button
              key={project.id}
              variant="secondary"
              label={`${project.title} · ${project.format}`}
              onPress={() => onOpenProject(project.id)}
            />
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}
