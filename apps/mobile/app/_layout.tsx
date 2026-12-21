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
        <Stack.Screen name="opportunity/[id]/index" options={{ title: 'Opportunity' }} />
        <Stack.Screen name="opportunity/[id]/apply" options={{ title: 'Draft' }} />
        <Stack.Screen name="dev/status" options={{ title: 'Developer tools' }} />
        <Stack.Screen name="poc/feed" options={{ title: 'Feed scroll test' }} />
        <Stack.Screen name="poc/form" options={{ title: 'Form accessibility test' }} />
      </Stack>
    </>
  );
}
