import { z } from 'zod';
import { PREVIEW_TOKEN_MIN } from './preview';
import { appEnvSchema } from './system';

const commaList = z
  .string()
  .default('')
  .transform((value) =>
    value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
  );

/** Server environment. The API refuses to start if this does not parse. */
export const apiEnvSchema = z
  .object({
    APP_ENV: appEnvSchema,
    HOST: z.string().default('0.0.0.0'),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
    CORS_ORIGINS: commaList,
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    MIN_CLIENT_VERSION: z
      .string()
      .regex(/^\d+\.\d+\.\d+$/)
      .default('0.1.0'),
    /**
     * Serve synthetic demonstration content (feed, people, opportunities) while real
     * accounts are not live. Defaults to on for local and test, off elsewhere, and is
     * refused in production so demo data can never be presented as real.
     */
    DEMO_CONTENT: z.enum(['on', 'off']).optional(),
    /**
     * Admin preview mode: staff identities come from a request header instead of real
     * staff sign-in, so the admin app and its permission rules can be reviewed before
     * staff sign-in exists. It is NOT security. Defaults to on for local and test only,
     * and is refused in staging and production. With it off every /admin route is 401.
     */
    ADMIN_PREVIEW: z.enum(['on', 'off']).optional(),
    /**
     * Private preview: a shared secret the website's server sends on every request.
     * When set, the API answers nobody without it (except /health). Required whenever
     * demonstration content is on outside local and test, so a hosted demonstration is
     * never open to the public. It is a gate on a demonstration, not sign-in.
     */
    PREVIEW_ACCESS_TOKEN: z
      .string()
      .min(PREVIEW_TOKEN_MIN, `must be at least ${PREVIEW_TOKEN_MIN} characters`)
      .optional(),
  })
  .transform((env, ctx) => {
    const local = env.APP_ENV === 'local' || env.APP_ENV === 'test';
    const demoContent = env.DEMO_CONTENT ?? (local ? 'on' : 'off');
    const adminPreview = env.ADMIN_PREVIEW ?? (local ? 'on' : 'off');
    if (env.APP_ENV === 'production' && demoContent === 'on') {
      ctx.addIssue({
        code: 'custom',
        path: ['DEMO_CONTENT'],
        message: 'must be off in production',
      });
    }
    if (!local && demoContent === 'on' && !env.PREVIEW_ACCESS_TOKEN) {
      ctx.addIssue({
        code: 'custom',
        path: ['PREVIEW_ACCESS_TOKEN'],
        message: 'is required when DEMO_CONTENT is on outside local and test',
      });
    }
    if (!local && adminPreview === 'on') {
      ctx.addIssue({
        code: 'custom',
        path: ['ADMIN_PREVIEW'],
        message: 'is only allowed in local and test environments',
      });
    }
    return { ...env, DEMO_CONTENT: demoContent, ADMIN_PREVIEW: adminPreview };
  });
export type ApiEnv = z.output<typeof apiEnvSchema>;

export class EnvValidationError extends Error {
  constructor(public readonly issues: string[]) {
    super(`Invalid environment:\n${issues.map((issue) => `  - ${issue}`).join('\n')}`);
    this.name = 'EnvValidationError';
  }
}

export function parseApiEnv(source: Record<string, string | undefined>): ApiEnv {
  const result = apiEnvSchema.safeParse(source);
  if (!result.success) {
    throw new EnvValidationError(
      result.error.issues.map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`),
    );
  }
  return result.data;
}
