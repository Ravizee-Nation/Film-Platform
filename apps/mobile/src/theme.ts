import { colors, type ColorScheme, type Palette } from '@film/ui';
import { useColorScheme } from 'react-native';

export function useScheme(): ColorScheme {
  return useColorScheme() === 'dark' ? 'dark' : 'light';
}

export function usePalette(): Palette {
  return colors[useScheme()];
}
