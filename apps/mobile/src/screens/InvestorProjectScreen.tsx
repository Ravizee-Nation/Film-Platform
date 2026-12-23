import { accessLine, INVESTOR_NOTICE } from '@film/domain';
import { useCallback } from 'react';
import {
  Button,
  Card,
  DemoNotice,
  Heading,
  LoadingState,
  Screen,
  StateMessage,
  Text,
} from '../components';
import { loadInvestorProject, type InvestorProjectLoader } from '../investor';
import { useLoaded } from '../messaging';

/**
 * One project as a partner may see it. The document room is read on the web; the
 * phone says whether it is open and how many documents it holds, never more.
 */
export function InvestorProjectScreen({
  id,
  load = loadInvestorProject,
}: {
  id: string;
  load?: InvestorProjectLoader;
}) {
  const loadThis = useCallback(() => load(id), [load, id]);
  const { state, reload } = useLoaded(loadThis);
  if (state.status === 'loading') {
    return (
      <Screen testID="investor-project">
        <LoadingState label="Loading project" />
      </Screen>
    );
  }
  if (state.status === 'not_found') {
    return (
      <Screen testID="investor-project">
        <StateMessage
          title="This project is not available"
          body="It may not exist, or its owner has not opened it to partners."
        />
      </Screen>
    );
  }
  if (state.status === 'unavailable') {
    return (
      <Screen testID="investor-project">
        <StateMessage
          tone="error"
          title="We couldn't load this project"
          body="Check your connection and try again."
          action={<Button label="Try again" onPress={() => void reload()} />}
        />
      </Screen>
    );
  }
  const { project, summary, team, room } = state.value.detail;
  return (
    <Screen testID="investor-project">
      <DemoNotice text={INVESTOR_NOTICE} />
      <Heading level="title">{project.title}</Heading>
      <Card>
        <Text variant="small" muted>
          {project.format} · {project.stage} · {project.location}
        </Text>
        <Text>{project.logline}</Text>
        <Text>{summary}</Text>
        <Text variant="small" muted>
          Owner: {project.ownerName}. Open to: {project.openTo.join(', ')}.
        </Text>
        <Text variant="small" muted>
          Team: {team.map((member) => `${member.name} (${member.role})`).join(', ')}
        </Text>
      </Card>
      <Card>
        <Heading level="heading">Pitch access</Heading>
        <Text testID="investor-access">{accessLine(project.access)}</Text>
        <Text variant="small" muted>
          Asking for access and asking for an introduction are not available in this demonstration.
        </Text>
      </Card>
      <Card>
        <Heading level="heading">Document room</Heading>
        {room ? (
          <Text testID="investor-room">
            Open: {room.documents.length} {room.documents.length === 1 ? 'document' : 'documents'}.
            Documents are read on the web, view only.
          </Text>
        ) : (
          <Text testID="investor-room" muted>
            Closed to you. You cannot see which documents it holds, or how many, until the owner
            grants access.
          </Text>
        )}
      </Card>
    </Screen>
  );
}
