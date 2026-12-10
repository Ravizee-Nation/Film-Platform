import Ionicons from '@expo/vector-icons/Ionicons';
import { minTouchTarget, notificationsDestination } from '@film/ui';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';
import { usePalette } from '../theme';

/** The header bell on every tab (blueprint decision UX-2). */
export function NotificationsButton() {
  const palette = usePalette();
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={notificationsDestination.label}
      onPress={() => router.push('/notifications')}
      style={({ pressed }) => [styles.button, pressed && { opacity: 0.6 }]}
    >
      <Ionicons name="notifications-outline" size={24} color={palette.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: minTouchTarget,
    height: minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
