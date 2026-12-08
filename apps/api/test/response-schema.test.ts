// Response schemas are a second safeguard for private fields (tech-stack §4.4):
// whatever a handler returns, only fields declared in the schema reach the client.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';

import type { App } from '../src/app.ts';
import { buildTestApp } from './helpers.ts';

const orderResponse = z.object({
  id: z.string(),
  status: z.string(),
  rider: z.object({ name: z.string() }),
  attempts: z.array(z.object({ number: z.number() })),
});

let app: App;
beforeAll(async () => {
  app = await buildTestApp();

  app.get('/api/test/order', { schema: { response: { 200: orderResponse } } }, () => ({
    id: 'ord_1',
    status: 'PICKED_UP',
    deliveryCode: '482913',
    rider: { name: 'Ada', phone: '+2348000000000' },
    attempts: [{ number: 1, internalNotes: 'private' }],
  }));

  // Deliberately the wrong shape, as a buggy handler might return.
  const broken = { id: 42, deliveryCode: '482913' } as unknown as z.infer<typeof orderResponse>;
  app.get('/api/test/broken', { schema: { response: { 200: orderResponse } } }, () => broken);

  app.post(
    '/api/test/echo',
    {
      schema: {
        body: z.object({ name: z.string().min(1) }),
        querystring: z.object({ limit: z.coerce.number().int().max(100).optional() }),
        response: { 200: z.object({ name: z.string() }) },
      },
    },
    (request) => ({ name: request.body.name }),
  );

  await app.ready();
});
afterAll(() => app.close());

describe('response schemas', () => {
  it('removes undeclared fields at every level of the raw response', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/test/order' });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body)).toEqual({
      id: 'ord_1',
      status: 'PICKED_UP',
      rider: { name: 'Ada' },
      attempts: [{ number: 1 }],
    });
    expect(res.body).not.toMatch(/deliveryCode|482913|phone|\+234|internalNotes|private/);
  });

  it('fails with a generic 500 when a handler returns the wrong shape', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/test/broken' });
    expect(res.statusCode).toBe(500);
    expect(res.json()).toEqual({
      error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' },
    });
    expect(res.body).not.toMatch(/482913|deliveryCode/);
  });
});

describe('request validation', () => {
  it('accepts a valid request', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/test/echo', payload: { name: 'x' } });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ name: 'x' });
  });

  it('rejects an invalid body with field issues', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/test/echo', payload: { name: '' } });
    expect(res.statusCode).toBe(400);
    const body = res.json<{ error: { code: string; issues: { path: string }[] } }>();
    expect(body.error.code).toBe('VALIDATION_FAILED');
    expect(body.error.issues.map((issue) => issue.path)).toContain('/name');
  });

  it('rejects an invalid query string', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/test/echo?limit=500',
      payload: { name: 'x' },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json<{ error: { code: string } }>().error.code).toBe('VALIDATION_FAILED');
  });

  it('rejects malformed JSON with the standard error shape', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/test/echo',
      headers: { 'content-type': 'application/json' },
      payload: '{"name":',
    });
    expect(res.statusCode).toBe(400);
    expect(res.json<{ error: { code: string } }>().error.code).toMatch(/^FST_ERR/);
  });
});
