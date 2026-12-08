import Ionicons from '@expo/vector-icons/Ionicons';
import { spacing } from '@film/ui';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { usePalette } from '../theme';
import { Heading, Text } from './Text';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** A placeholder for a section whose feature has not shipped yet. */
export function EmptyState({ icon, title, body }: { icon: IconName; title: string; body: string }) {
  const palette = usePalette();
  return (
    <View style={styles.container} testID="empty-state">
      <Ionicons
        name={icon}
        size={40}
        color={palette.textMuted}
        accessibilityElementsHidden
        importantForAccessibility="no"
      />
      <Heading level="heading" style={styles.center}>
        {title}
      </Heading>
      <Text muted style={styles.center}>
        {body}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl },
  center: { textAlign: 'center' },
});
