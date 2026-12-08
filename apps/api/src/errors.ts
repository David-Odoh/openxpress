// One error shape for every API response: { error: { code, message, issues? } }.
// 5xx responses never include internal details; those go to the log only.
import type { FastifyError, FastifyInstance } from 'fastify';
import {
  hasZodFastifySchemaValidationErrors,
  isResponseSerializationError,
} from 'fastify-type-provider-zod';
import { z } from 'zod';

import { sanitizeUrl } from './logging/url.ts';

export const errorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    issues: z.array(z.object({ path: z.string(), message: z.string() })).optional(),
  }),
});

export type ErrorResponse = z.infer<typeof errorResponseSchema>;

export function registerErrorHandlers(app: FastifyInstance): void {
  app.setErrorHandler((error: FastifyError, request, reply) => {
    if (hasZodFastifySchemaValidationErrors(error)) {
      const body: ErrorResponse = {
        error: {
          code: 'VALIDATION_FAILED',
          message: `Invalid request ${error.validationContext ?? 'data'}`,
          issues: error.validation.map((issue) => ({
            path: issue.instancePath,
            message: issue.message ?? 'Invalid value',
          })),
        },
      };
      return reply.code(400).send(body);
    }

    if (isResponseSerializationError(error)) {
      // A handler returned data that doesn't match its response schema: a server bug.
      request.log.error(
        { method: error.method, url: sanitizeUrl(error.url), issues: error.cause.issues },
        'response does not match its schema',
      );
      return reply.code(500).send(internalError());
    }

    const status = error.statusCode ?? 500;
    if (status >= 400 && status < 500) {
      // Fastify's own client errors (bad JSON, body too large, wrong content type...).
      const body: ErrorResponse = {
        error: { code: error.code, message: error.message },
      };
      return reply.code(status).send(body);
    }

    request.log.error({ err: error }, 'unhandled error');
    return reply.code(500).send(internalError());
  });

  app.setNotFoundHandler((_request, reply) => {
    const body: ErrorResponse = { error: { code: 'NOT_FOUND', message: 'Route not found' } };
    return reply.code(404).send(body);
  });
}

function internalError(): ErrorResponse {
  return { error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } };
}
