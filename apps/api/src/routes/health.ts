// Liveness check used by Docker Compose, Caddy and the uptime check.
// A database readiness check is added with the Drizzle setup (task 1.6).
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';

const healthResponseSchema = z.object({ status: z.literal('ok') });

export const healthRoutes: FastifyPluginAsyncZod = (app) => {
  app.get(
    '/health',
    {
      schema: {
        summary: 'Check that the API is running',
        tags: ['system'],
        response: { 200: healthResponseSchema },
      },
    },
    () => ({ status: 'ok' as const }),
  );
  return Promise.resolve();
};
