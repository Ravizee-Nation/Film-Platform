import { randomUUID } from 'node:crypto';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import swagger from '@fastify/swagger';
import Fastify, { type FastifyInstance } from 'fastify';
import {
  jsonSchemaTransform,
  jsonSchemaTransformObject,
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod';
import type { AuditStore } from '@film/db';
import { buildError, constantTimeEqual, PREVIEW_TOKEN_HEADER, type ApiEnv } from '@film/domain';
import packageJson from '../package.json' with { type: 'json' };
import { registerAccessPolicy } from './access';
import { recordAudit } from './admin/audit';
import { resolvePreviewStaff } from './admin/preview';
import { registerErrorHandling } from './errors';
import { createAdminQueues } from './admin/state';
import { adminRoutes } from './routes/admin';
import { adminOperationsRoutes } from './routes/admin-operations';
import { discoverRoutes } from './routes/discover';
import { feedRoutes } from './routes/feed';
import { opportunityRoutes } from './routes/opportunities';
import { messagingRoutes } from './routes/messaging';
import { myApplicationsRoutes } from './routes/my-applications';
import { accountRoutes } from './routes/account';
import { connectionsRoutes } from './routes/connections';
import { investorRoutes } from './routes/investor';
import { studioRoutes } from './routes/studio';
import { workspaceRoutes } from './routes/workspace';
import { systemRoutes } from './routes/system';

export interface DatabaseHandle {
  ping(): Promise<void>;
  close(): Promise<void>;
}

export interface BuildAppOptions {
  env: Pick<ApiEnv, 'APP_ENV' | 'CORS_ORIGINS' | 'LOG_LEVEL' | 'MIN_CLIENT_VERSION'> &
    Partial<Pick<ApiEnv, 'DEMO_CONTENT' | 'ADMIN_PREVIEW' | 'PREVIEW_ACCESS_TOKEN'>>;
  database: DatabaseHandle;
  /** Where staff actions are recorded. PostgreSQL in every deployed environment. */
  audit: AuditStore;
  /** Extra routes, used by tests to exercise the access policy. */
  register?: (app: FastifyInstance) => void | Promise<void>;
}

export const API_VERSION = packageJson.version;
export const BODY_LIMIT_BYTES = 1_048_576;
const REQUEST_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export async function buildApp({ env, database, audit, register }: BuildAppOptions) {
  const app = Fastify({
    bodyLimit: BODY_LIMIT_BYTES,
    requestIdHeader: false,
    genReqId: (request) => {
      const incoming = request.headers['x-request-id'];
      return typeof incoming === 'string' && REQUEST_ID_PATTERN.test(incoming)
        ? incoming
        : randomUUID();
    },
    logger: {
      level: env.LOG_LEVEL,
      redact: [
        'req.headers.authorization',
        'req.headers.cookie',
        'req.headers["x-preview-token"]',
        'res.headers["set-cookie"]',
      ],
    },
  }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  app.addHook('onRequest', async (request, reply) => {
    reply.header('x-request-id', request.id);
  });
  // Private preview: with a token configured, only the website's server gets answers.
  // /health stays open so a host can check the process is up; it carries no content.
  const previewToken = env.PREVIEW_ACCESS_TOKEN;
  if (previewToken) {
    app.addHook('onRequest', async (request, reply) => {
      const path = request.url.split('?')[0];
      if (path === '/health') return;
      const given = request.headers[PREVIEW_TOKEN_HEADER];
      if (typeof given === 'string' && constantTimeEqual(given, previewToken)) return;
      return reply
        .code(401)
        .send(buildError('UNAUTHENTICATED', 'This preview is private.', request.id));
    });
  }
  app.addHook('onClose', async () => {
    await database.close();
  });

  registerErrorHandling(app);

  await app.register(helmet);
  // @fastify/cors adds an internal `OPTIONS *` preflight route, so it is
  // registered before the access policy starts checking route declarations.
  await app.register(cors, { origin: env.CORS_ORIGINS.length > 0 ? env.CORS_ORIGINS : false });
  registerAccessPolicy(app, {
    // Staff identities: preview mode only, until staff sign-in is built. With preview
    // off there is no resolver, so every admin route answers 401.
    resolveStaff: env.ADMIN_PREVIEW === 'on' ? resolvePreviewStaff : undefined,
    onStaffDenied: async (request, staff, permission) => {
      try {
        await recordAudit(audit, request, staff, {
          action: 'access.denied',
          outcome: 'denied',
          details: { permission, route: `${request.method} ${request.routeOptions.url ?? ''}` },
        });
      } catch (error) {
        request.log.error({ err: error }, 'could not audit a denied admin request');
      }
    },
  });
  await app.register(swagger, {
    openapi: {
      openapi: '3.1.0',
      info: {
        title: 'Film Platform API',
        version: API_VERSION,
        description: 'The single API shared by the iOS, Android and web clients.',
      },
    },
    transform: jsonSchemaTransform,
    transformObject: jsonSchemaTransformObject,
  });

  await app.register(systemRoutes, {
    apiVersion: API_VERSION,
    environment: env.APP_ENV,
    minimumClientVersion: env.MIN_CLIENT_VERSION,
    pingDatabase: () => database.ping(),
  });

  await app.register(feedRoutes, { demoContent: env.DEMO_CONTENT ?? 'off' });
  await app.register(discoverRoutes, { demoContent: env.DEMO_CONTENT ?? 'off' });
  await app.register(opportunityRoutes, { demoContent: env.DEMO_CONTENT ?? 'off' });
  await app.register(studioRoutes, { demoContent: env.DEMO_CONTENT ?? 'off' });
  await app.register(accountRoutes, { demoContent: env.DEMO_CONTENT ?? 'off' });
  await app.register(connectionsRoutes, { demoContent: env.DEMO_CONTENT ?? 'off' });
  await app.register(investorRoutes, { demoContent: env.DEMO_CONTENT ?? 'off' });
  await app.register(messagingRoutes, { demoContent: env.DEMO_CONTENT ?? 'off' });
  await app.register(myApplicationsRoutes, { demoContent: env.DEMO_CONTENT ?? 'off' });
  await app.register(workspaceRoutes, { demoContent: env.DEMO_CONTENT ?? 'off' });
  const demoContent = env.DEMO_CONTENT ?? 'off';
  const queues = createAdminQueues(demoContent);
  await app.register(adminRoutes, { audit, demoContent, queues });
  await app.register(adminOperationsRoutes, {
    audit,
    demoContent,
    queues,
    apiVersion: API_VERSION,
    environment: env.APP_ENV,
    adminPreview: env.ADMIN_PREVIEW ?? 'off',
    pingDatabase: () => database.ping(),
  });

  if (register) await register(app);

  await app.ready();
  return app;
}
