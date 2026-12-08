// Builds the Fastify app without starting it, so tests can use app.inject().
import Fastify from 'fastify';
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod';

import type { Config } from './config.ts';
import { registerErrorHandlers } from './errors.ts';
import { registerOpenApi } from './plugins/openapi.ts';
import { healthRoutes } from './routes/health.ts';

export async function buildApp(config: Config) {
  // Log redaction rules are added in task 1.5.
  const app = Fastify({ logger: { level: config.logLevel } }).withTypeProvider<ZodTypeProvider>();

  // Requests are validated and responses serialized with Zod. A response schema
  // removes every field it doesn't declare (tested in test/response-schema.test.ts).
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  registerErrorHandlers(app);
  await registerOpenApi(app);

  await app.register(healthRoutes, { prefix: '/api' });

  return app;
}

export type App = Awaited<ReturnType<typeof buildApp>>;
