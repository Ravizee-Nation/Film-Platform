import type { FastifyInstance } from 'fastify';
import type { AuditStore } from '@film/db';
import { createMemoryAuditStore } from '../src/admin/audit';
import { buildApp, type BuildAppOptions, type DatabaseHandle } from '../src/app';

export const testEnv: BuildAppOptions['env'] = {
  APP_ENV: 'test',
  CORS_ORIGINS: ['http://allowed.test'],
  LOG_LEVEL: 'silent',
  MIN_CLIENT_VERSION: '0.1.0',
  DEMO_CONTENT: 'on',
  ADMIN_PREVIEW: 'on',
};

export function fakeDatabase(overrides: Partial<DatabaseHandle> = {}): DatabaseHandle {
  return { ping: async () => {}, close: async () => {}, ...overrides };
}

export function createTestApp(
  options: {
    database?: DatabaseHandle;
    register?: (app: FastifyInstance) => void | Promise<void>;
    env?: Partial<BuildAppOptions['env']>;
    audit?: AuditStore;
  } = {},
) {
  return buildApp({
    env: { ...testEnv, ...options.env },
    database: options.database ?? fakeDatabase(),
    audit: options.audit ?? createMemoryAuditStore(),
    register: options.register,
  });
}
