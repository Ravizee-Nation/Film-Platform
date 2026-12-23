import { seatRoleLabel } from '@film/domain';
import { useRouter } from 'expo-router';
import {
  Button,
  DemoNotice,
  LoadingState,
  MessageRow,
  Screen,
  StateMessage,
  Text,
} from '../components';
import { useLoaded } from '../messaging';
import { DEMO_WORKSPACE_NOTICE, loadMemberships, type MembershipsLoader } from '../workspace';

/** The organizations a person holds a seat in. One person can work in several. Read-only. */
export function WorkspaceScreen({ load = loadMemberships }: { load?: MembershipsLoader }) {
  const router = useRouter();
  const { state, reload } = useLoaded(load);

  if (state.status === 'loading') {
    return (
      <Screen testID="workspace">
        <LoadingState label="Loading your organizations" />
      </Screen>
    );
  }
  if (state.status === 'not_found') {
    return (
      <Screen testID="workspace">
        <StateMessage
          title="Organization workspaces are not open yet"
          body="Verified industry partners will manage their listings and team here."
        />
      </Screen>
    );
  }
  if (state.status === 'unavailable') {
    return (
      <Screen testID="workspace">
        <StateMessage
          tone="error"
          title="We couldn't load your organizations"
          body="Check your connection and try again."
          action={<Button label="Try again" onPress={() => void reload()} />}
        />
      </Screen>
    );
  }

  const { viewer, memberships } = state.value.page;
  return (
    <Screen testID="workspace">
      <Text muted>
        Where studios, casting teams and other industry partners manage listings, applicants and
        their team.
      </Text>
      <DemoNotice text={DEMO_WORKSPACE_NOTICE(viewer.name)} />
      {memberships.length === 0 ? (
        <StateMessage
          title="You are not part of an organization"
          body="When an organization invites you to a seat, its workspace will appear here."
        />
      ) : (
        memberships.map(({ organization, seat }) => (
          <MessageRow
            key={organization.id}
            title={organization.name}
            meta={[
              organization.kind,
              organization.location,
              organization.verified ? 'Verified' : 'Not verified',
            ]}
            lines={[`Your seat: ${seatRoleLabel(seat)}`]}
            time=""
            unread={false}
            onPress={() =>
              router.push({ pathname: '/workspace/[id]', params: { id: organization.id } })
            }
          />
        ))
      )}
      <Button
        variant="secondary"
        label="Register an organization"
        onPress={() => router.push('/workspace/register')}
      />
    </Screen>
  );
}
