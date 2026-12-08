import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { App } from '../src/app.ts';
import { buildTestApp } from './helpers.ts';

let app: App;
beforeAll(async () => {
  app = await buildTestApp();
});
afterAll(() => app.close());

describe('GET /api/health', () => {
  it('reports the API is running', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: 'ok' });
  });

  it('returns the standard error shape for unknown routes', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/nope' });
    expect(res.statusCode).toBe(404);
    expect(res.json()).toEqual({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
  });
});

describe('GET /api/health/ready', () => {
  it('reports ready when the readiness check passes', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/health/ready' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: 'ok' });
  });

  it('reports not ready, without details, when the check fails', async () => {
    const failing = await buildTestApp({
      checkReady: () => Promise.reject(new Error('connect ECONNREFUSED 10.0.0.5:5432')),
    });
    try {
      const res = await failing.inject({ method: 'GET', url: '/api/health/ready' });
      expect(res.statusCode).toBe(503);
      expect(res.json()).toEqual({ error: { code: 'NOT_READY', message: 'The API is not ready' } });
      expect(res.body).not.toContain('ECONNREFUSED');
    } finally {
      await failing.close();
    }
  });
});
