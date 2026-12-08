// Health checks for Docker Compose, Caddy and the outside uptime check.
// - /api/health: liveness. The process is up and serving requests.
// - /api/health/ready: readiness. Its dependencies (the database) answer too.
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { errorResponseSchema, type ErrorResponse } from '../errors.ts';

const healthResponseSchema = z.object({ status: z.literal('ok') });

export interface HealthRoutesOptions {
  /** Resolves when the API's dependencies are reachable; rejects otherwise. */
  readonly checkReady: () => Promise<void>;
}

export const healthRoutes: FastifyPluginAsyncZod<HealthRoutesOptions> = (app, options) => {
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

  app.get(
    '/health/ready',
    {
      schema: {
        summary: 'Check that the API and its database are ready',
        tags: ['system'],
        response: { 200: healthResponseSchema, 503: errorResponseSchema },
      },
    },
    async (request, reply) => {
      try {
        await options.checkReady();
        return { status: 'ok' as const };
      } catch (error) {
        request.log.warn({ err: error }, 'readiness check failed');
        const body: ErrorResponse = {
          error: { code: 'NOT_READY', message: 'The API is not ready' },
        };
        return reply.code(503).send(body);
      }
    },
  );

  return Promise.resolve();
};
