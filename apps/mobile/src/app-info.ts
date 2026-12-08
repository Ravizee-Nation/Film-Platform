import Constants from 'expo-constants';

export type AppVariant = 'development' | 'staging' | 'production';

/** The build variant from app.config.ts (extra.appVariant). */
export function appVariant(
  extra: Record<string, unknown> | undefined = Constants.expoConfig?.extra,
): AppVariant {
  const value = extra?.appVariant;
  return value === 'staging' || value === 'production' ? value : 'development';
}

/** Developer tools (API status and the Phase 0 test screens) exist only in development builds. */
export function showDeveloperTools(variant: AppVariant = appVariant()): boolean {
  return variant === 'development';
}

export function appVersion(): string {
  return Constants.expoConfig?.version ?? 'unknown';
}
