import { checkStudio, publicProfileOf, studioHasContent } from '@film/domain';
import { spacing } from '@film/ui';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Heading, ListRow, ProfileBody, Screen, Text } from '../components';
import { appVersion, showDeveloperTools } from '../app-info';
import { sessionStudio, useStudio, type StudioStore } from '../studio';
import { usePalette } from '../theme';

/**
 * The Profile tab: the member's own profile exactly as a visitor would receive it
 * (the same rules decide what is included, and the same component draws it), the
 * way into Creator Studio, and settings.
 */
export function ProfileScreen({
  developerTools = showDeveloperTools(),
  store = sessionStudio,
}: {
  developerTools?: boolean;
  store?: StudioStore;
}) {
  const router = useRouter();
  const palette = usePalette();
  const { draft } = useStudio(store);
  const profile = publicProfileOf(draft);
  const hidden = draft.portfolio.filter((item) => item.visibility === 'private').length;

  return (
    <Screen testID="section-profile">
      {!studioHasContent(draft) ? (
        <Card>
          <Heading level="heading">You have not started your profile</Heading>
          <Text muted>
            A few short steps start it. Then build it out in Creator Studio: your disciplines,
            credits, portfolio and written works, with control over who sees each one.
          </Text>
          <Button label="Set up your profile" onPress={() => router.push('/onboarding')} />
          <Button
            variant="secondary"
            label="Open Creator Studio"
            onPress={() => router.push('/studio')}
          />
        </Card>
      ) : profile === null ? (
        <Card>
          <Heading level="heading">Your profile is not ready to show yet</Heading>
          {Object.values(checkStudio(draft).errors).map((message) => (
            <Text key={message}>{message}</Text>
          ))}
          <Button label="Finish your profile" onPress={() => router.push('/studio/profile')} />
        </Card>
      ) : (
        <>
          <View style={[styles.banner, { borderColor: palette.border }]}>
            <Text variant="small" muted>
              Preview: this is what a visitor would see.{' '}
              {draft.sample ? `${draft.name} is fictional. ` : ''}It is a draft in this app and is
              not published.
            </Text>
          </View>
          <ProfileBody person={profile} />
          <Text variant="small" muted>
            {hidden > 0
              ? `${hidden} portfolio ${hidden === 1 ? 'item is' : 'items are'} set to Only me and not mentioned to visitors. `
              : ''}
            Written works never appear on your profile.
          </Text>
          <Button label="Edit in Creator Studio" onPress={() => router.push('/studio')} />
        </>
      )}

      <Heading level="heading">Organizations</Heading>
      <Card>
        <ListRow
          label="Organization workspaces"
          detail="Listings, applicants and team seats"
          onPress={() => router.push('/workspace')}
        />
        <ListRow
          label="Connections"
          detail="People you are connected with, and who you follow"
          onPress={() => router.push('/connections')}
        />
        <ListRow
          label="Project partnerships"
          detail="For approved investors, sponsors and partners"
          onPress={() => router.push('/investor')}
        />
      </Card>

      <Heading level="heading">Settings</Heading>
      <Card>
        <ListRow
          label="About this platform"
          detail="What it is and who it is for"
          onPress={() => router.push('/welcome')}
        />
        <ListRow
          label="All settings"
          detail="Account, privacy, notifications and help"
          onPress={() => router.push('/settings')}
        />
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
    </Screen>
  );
}

const styles = StyleSheet.create({
  banner: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 8, padding: spacing.sm },
});
