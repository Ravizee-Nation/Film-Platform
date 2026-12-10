import { Tabs } from 'expo-router';
import { NotificationsButton } from '../../src/components/NotificationsButton';
import { tabOptions, tabRouteName, tabScreenOptions, tabSections } from '../../src/navigation';
import { useScheme } from '../../src/theme';

export default function TabsLayout() {
  const scheme = useScheme();
  return (
    <Tabs
      screenOptions={{ ...tabScreenOptions(scheme), headerRight: () => <NotificationsButton /> }}
    >
      {tabSections.map((section) => (
        <Tabs.Screen key={section.key} name={tabRouteName(section)} options={tabOptions(section)} />
      ))}
    </Tabs>
  );
}
