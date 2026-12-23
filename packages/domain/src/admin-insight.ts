import { z } from 'zod';
import { staffRoleSchema } from './staff';

/**
 * Insights are totals only. A count between 1 and 4 is withheld, so that a small number
 * cannot point at a particular person.
 */
export const INSIGHT_SMALL_COUNT = 5;
export function withholdSmall(count: number): number | null {
  return count > 0 && count < INSIGHT_SMALL_COUNT ? null : count;
}
export function insightValue(value: number | null): string {
  return value === null ? `Fewer than ${INSIGHT_SMALL_COUNT}` : value.toLocaleString('en-GB');
}

export const insightsSchema = z
  .object({
    period: z.string(),
    groups: z.array(
      z.object({
        heading: z.string(),
        figures: z.array(
          z.object({ label: z.string(), value: z.number().int().nonnegative().nullable() }),
        ),
      }),
    ),
    generatedAt: z.iso.datetime(),
    demo: z.boolean(),
  })
  .meta({ id: 'AdminInsights' });
export type AdminInsights = z.infer<typeof insightsSchema>;

export const systemStatusSchema = z
  .object({
    environment: z.string(),
    apiVersion: z.string(),
    checks: z.array(z.object({ name: z.string(), ok: z.boolean(), note: z.string() })),
    checkedAt: z.iso.datetime(),
  })
  .meta({ id: 'AdminSystemStatus' });
export type SystemStatus = z.infer<typeof systemStatusSchema>;

export const staffMemberSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: staffRoleSchema,
  twoFactor: z.boolean(),
  lastActiveAt: z.iso.datetime(),
});
export const staffDirectorySchema = z
  .object({ members: z.array(staffMemberSchema), demo: z.boolean() })
  .meta({ id: 'StaffDirectory' });
export type StaffDirectory = z.infer<typeof staffDirectorySchema>;

export const platformSettingsSchema = z
  .object({
    groups: z.array(
      z.object({
        heading: z.string(),
        settings: z.array(
          z.object({
            label: z.string(),
            value: z.string(),
            source: z.enum(['code', 'environment']),
          }),
        ),
      }),
    ),
  })
  .meta({ id: 'PlatformSettings' });
export type PlatformSettings = z.infer<typeof platformSettingsSchema>;
