// Builds the Fastify app without starting it, so tests can use app.inject().
import Fastify, { type FastifyBaseLogger } from 'fastify';
import type { DestinationStream } from 'pino';
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod';

import type { Config } from './config.ts';
import { registerErrorHandlers } from './errors.ts';
import { createLogger } from './logging/logger.ts';
import { registerOpenApi } from './plugins/openapi.ts';
import { healthRoutes } from './routes/health.ts';

export interface BuildAppOptions {
  /** Resolves when the database (and later other dependencies) can be reached. */
  readonly checkReady: () => Promise<void>;
  /** Where logs are written; stdout by default. Tests pass an in-memory stream. */
  readonly logDestination?: DestinationStream;
}

export async function buildApp(config: Config, options: BuildAppOptions) {
  // Typed as Fastify's logger so routes and plugins keep Fastify's default types.
  const loggerInstance: FastifyBaseLogger = createLogger(config, {
    name: 'api',
    destination: options.logDestination,
  });
  const app = Fastify({ loggerInstance }).withTypeProvider<ZodTypeProvider>();

  // Requests are validated and responses serialized with Zod. A response schema
  // removes every field it doesn't declare (tested in test/response-schema.test.ts).
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  registerErrorHandlers(app);
  await registerOpenApi(app);

  await app.register(healthRoutes, { prefix: '/api', checkReady: options.checkReady });

  return app;
}

export type App = Awaited<ReturnType<typeof buildApp>>;
