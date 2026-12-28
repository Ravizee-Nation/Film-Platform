import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { stackScreenOptions } from '../src/navigation';
import { useScheme } from '../src/theme';

export default function RootLayout() {
  const scheme = useScheme();
  return (
    <>
      <StatusBar style="auto" />
      <Stack screenOptions={stackScreenOptions(scheme)}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
        <Stack.Screen name="people/[id]" options={{ title: 'Profile' }} />
        <Stack.Screen name="projects/[id]" options={{ title: 'Project' }} />
        <Stack.Screen name="organizations/[id]" options={{ title: 'Organization' }} />
        <Stack.Screen name="post/[id]" options={{ title: 'Post' }} />
        <Stack.Screen name="post/new" options={{ title: 'Write a post' }} />
        <Stack.Screen name="opportunity/[id]/index" options={{ title: 'Opportunity' }} />
        <Stack.Screen name="opportunity/[id]/apply" options={{ title: 'Draft' }} />
        <Stack.Screen name="applications/index" options={{ title: 'My applications' }} />
        <Stack.Screen name="applications/[id]" options={{ title: 'Application' }} />
        <Stack.Screen name="messages/[id]" options={{ title: 'Conversation' }} />
        <Stack.Screen name="notification-settings" options={{ title: 'Notification settings' }} />
        <Stack.Screen name="connections" options={{ title: 'Connections' }} />
        <Stack.Screen name="saved-searches" options={{ title: 'Saved searches' }} />
        <Stack.Screen name="saved-opportunities" options={{ title: 'Saved opportunities' }} />
        <Stack.Screen name="investor/index" options={{ title: 'Project partnerships' }} />
        <Stack.Screen name="investor/[id]" options={{ title: 'Project' }} />
        <Stack.Screen name="settings/index" options={{ title: 'Settings' }} />
        <Stack.Screen name="settings/account" options={{ title: 'Account and security' }} />
        <Stack.Screen name="settings/privacy" options={{ title: 'Privacy' }} />
        <Stack.Screen name="settings/help" options={{ title: 'Help and policies' }} />
        <Stack.Screen name="workspace/index" options={{ title: 'Organization workspaces' }} />
        <Stack.Screen name="workspace/register" options={{ title: 'Register an organization' }} />
        <Stack.Screen name="workspace/[id]" options={{ title: 'Workspace' }} />
        <Stack.Screen name="workspace/applicants" options={{ title: 'Applicants' }} />
        <Stack.Screen name="workspace/applicant" options={{ title: 'Application' }} />
        <Stack.Screen name="workspace/shortlists" options={{ title: 'Shortlists' }} />
        <Stack.Screen name="workspace/talent" options={{ title: 'Talent search' }} />
        <Stack.Screen name="workspace/shortlist" options={{ title: 'Shortlist' }} />
        <Stack.Screen name="workspace/inbox" options={{ title: 'Organization inbox' }} />
        <Stack.Screen name="workspace/thread" options={{ title: 'Conversation' }} />
        <Stack.Screen name="welcome" options={{ title: 'Welcome' }} />
        <Stack.Screen name="auth-preview/[journey]" options={{ title: 'How sign-in will work' }} />
        <Stack.Screen name="onboarding" options={{ title: 'Set up your profile' }} />
        <Stack.Screen name="studio/index" options={{ title: 'Creator Studio' }} />
        <Stack.Screen name="studio/profile" options={{ title: 'Studio: Profile' }} />
        <Stack.Screen name="studio/credits" options={{ title: 'Studio: Credits' }} />
        <Stack.Screen name="studio/portfolio" options={{ title: 'Studio: Portfolio' }} />
        <Stack.Screen name="studio/works" options={{ title: 'Studio: Written works' }} />
        <Stack.Screen name="studio/projects" options={{ title: 'Studio: Projects' }} />
        <Stack.Screen name="studio/sharing" options={{ title: 'Studio: Sharing' }} />
        <Stack.Screen name="dev/status" options={{ title: 'Developer tools' }} />
        <Stack.Screen name="poc/feed" options={{ title: 'Feed scroll test' }} />
        <Stack.Screen name="poc/form" options={{ title: 'Form accessibility test' }} />
      </Stack>
    </>
  );
}
