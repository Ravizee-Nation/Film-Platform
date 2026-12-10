import type Ionicons from '@expo/vector-icons/Ionicons';
import type { AppSection } from '@film/ui';
import type { ComponentProps } from 'react';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** Tab icons: outline when idle, filled when selected. */
export const sectionIcons: Record<AppSection['key'], { idle: IconName; selected: IconName }> = {
  home: { idle: 'home-outline', selected: 'home' },
  discover: { idle: 'compass-outline', selected: 'compass' },
  opportunities: { idle: 'briefcase-outline', selected: 'briefcase' },
  messages: { idle: 'chatbubbles-outline', selected: 'chatbubbles' },
  profile: { idle: 'person-circle-outline', selected: 'person-circle' },
};
