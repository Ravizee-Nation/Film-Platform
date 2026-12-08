import { useRouter } from 'expo-router';
import { Card, Heading, ListRow } from '../components';
import { appVersion, showDeveloperTools } from '../app-info';
import { SectionScreen } from './SectionScreen';

export function ProfileScreen({
  developerTools = showDeveloperTools(),
}: {
  developerTools?: boolean;
}) {
  const router = useRouter();
  return (
    <SectionScreen section="profile">
      <Heading level="heading">Settings</Heading>
      <Card>
        <ListRow label="Appearance" detail="Matches your device" />
        <ListRow label="App version" detail={appVersion()} />
        {developerTools ? (
          <ListRow
            label="Developer tools"
            detail="API status and test screens"
            onPress={() => router.push('/dev/status')}
          />
        ) : null}
      </Card>
    </SectionScreen>
  );
}
