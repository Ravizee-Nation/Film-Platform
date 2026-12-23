import { disciplineLabel, materialsLine, projectMaterialAccessLabels } from '@film/domain';
import { spacing } from '@film/ui';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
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
import { loadProject, type ProjectLoader } from '../directory';
import { useLoaded } from '../messaging';

/** A public project page. Materials are named with how they are shared, never shown. */
export function ProjectScreen({
  id,
  load = loadProject,
  onBack,
  onOpenPerson,
  onOpenOrganization,
  onOpenListing,
}: {
  id: string;
  load?: ProjectLoader;
  onBack: () => void;
  onOpenPerson: (id: string) => void;
  onOpenOrganization: (id: string) => void;
  onOpenListing: (id: string) => void;
}) {
  const { state, reload } = useLoaded(useCallback(() => load(id), [id, load]));

  if (state.status === 'loading') {
    return (
      <Screen>
        <LoadingState label="Loading project" count={2} />
      </Screen>
    );
  }
  if (state.status === 'not_found') {
    return (
      <Screen>
        <StateMessage
          title="This project isn't available"
          body="It may have been removed, or it is not public."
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
          title="We couldn't load this project"
          body="Check your connection and try again."
          action={<Button label="Try again" onPress={() => void reload()} />}
        />
      </Screen>
    );
  }

  const project = state.value.project;
  const { owner } = project;
  return (
    <Screen testID="project">
      {project.synthetic ? (
        <DemoNotice text="Demonstration project. This project and the people and organizations on it are fictional." />
      ) : null}
      <Card>
        <View style={styles.row}>
          <Pill label={project.format} />
          <Pill label={project.stage} />
          <Pill label={project.location} />
        </View>
        <Heading level="title">{project.title}</Heading>
        <Text muted>By {owner.name}</Text>
        <Text>{project.logline}</Text>
        {owner.id ? (
          <Button
            variant="secondary"
            label={`View ${owner.name}`}
            onPress={() =>
              owner.type === 'person' ? onOpenPerson(owner.id!) : onOpenOrganization(owner.id!)
            }
          />
        ) : null}
      </Card>

      <Card>
        <Heading level="heading">About the project</Heading>
        <Text>{project.synopsis}</Text>
        {project.seeking.length > 0 ? (
          <Text variant="small">
            Looking for: {project.seeking.map(disciplineLabel).join(', ')}
          </Text>
        ) : null}
      </Card>

      <Card>
        <Heading level="heading">Team</Heading>
        {project.team.map((member) => (
          <Text key={`${member.name}-${member.role}`}>
            • {member.name} · {member.role}
          </Text>
        ))}
      </Card>

      <Card>
        <Heading level="heading">Materials</Heading>
        <Text variant="small" muted>
          {materialsLine(project.materials)}
        </Text>
        {project.materials.map((material) => (
          <Text key={material.label}>
            • {material.label} · {projectMaterialAccessLabels[material.access]}
          </Text>
        ))}
      </Card>
      <DemoNotice text="Materials are listed, not shown. The owner decides who can open each one. Requesting access opens with member accounts." />

      {project.listings.length > 0 ? (
        <Card>
          <Heading level="heading">Open opportunities on this project</Heading>
          {project.listings.map((listing) => (
            <Button
              key={listing.id}
              variant="secondary"
              label={listing.title}
              onPress={() => onOpenListing(listing.id)}
            />
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
});
