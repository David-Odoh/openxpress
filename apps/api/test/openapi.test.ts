import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { App } from '../src/app.ts';
import { buildTestApp } from './helpers.ts';

let app: App;
beforeAll(async () => {
  app = await buildTestApp();
});
afterAll(() => app.close());

describe('GET /api/openapi.json', () => {
  it('serves an OpenAPI 3.1 document built from the route schemas', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/openapi.json' });
    expect(res.statusCode).toBe(200);
    const doc = res.json<{
      openapi: string;
      paths: Record<string, Record<string, { responses: Record<string, unknown> }>>;
    }>();
    expect(doc.openapi).toBe('3.1.0');
    expect(doc.paths['/api/health']?.['get']?.responses['200']).toMatchObject({
      content: {
        'application/json': {
          schema: { type: 'object', properties: { status: { enum: ['ok'] } } },
        },
      },
    });
    expect(doc.paths).not.toHaveProperty('/api/openapi.json');
  });
});
