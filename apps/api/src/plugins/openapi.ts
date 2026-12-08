// Builds the OpenAPI document from the routes' Zod schemas and serves it at /api/openapi.json.
// The generated API client (task 1.11) is built from this document.
import fastifySwagger from '@fastify/swagger';
import type { FastifyInstance } from 'fastify';
import { jsonSchemaTransform } from 'fastify-type-provider-zod';

import packageJson from '../../package.json' with { type: 'json' };

export async function registerOpenApi(app: FastifyInstance): Promise<void> {
  await app.register(fastifySwagger, {
    openapi: {
      openapi: '3.1.0',
      info: {
        title: 'openxpress API',
        description: packageJson.description,
        version: packageJson.version,
      },
    },
    transform: jsonSchemaTransform,
  });

  app.get('/api/openapi.json', { schema: { hide: true } }, () => app.swagger());
}
