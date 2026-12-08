import { typography } from '@film/ui';
import type { ReactNode } from 'react';
import { Text as NativeText, type TextProps } from 'react-native';
import { usePalette } from '../theme';

type Variant = keyof typeof typography;

interface Props extends TextProps {
  variant?: Variant;
  muted?: boolean;
  children: ReactNode;
}

/** Body copy in the design system's type scale and colours. */
export function Text({ variant = 'body', muted = false, style, ...rest }: Props) {
  const palette = usePalette();
  return (
    <NativeText
      style={[typography[variant], { color: muted ? palette.textMuted : palette.text }, style]}
      {...rest}
    />
  );
}

/** A heading: announced as a header by screen readers. */
export function Heading({
  level = 'title',
  ...rest
}: Omit<Props, 'variant'> & { level?: 'display' | 'title' | 'heading' }) {
  return <Text accessibilityRole="header" variant={level} {...rest} />;
}
