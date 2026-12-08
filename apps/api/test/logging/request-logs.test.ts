// End-to-end check: nothing private reaches the API's log output.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';

import { buildApp, type App } from '../../src/app.ts';
import { loadConfig } from '../../src/config.ts';

const token = 'Zq3x9_Lk2-8hT4mN0pR7sV1wY5aC6dE8fG2hJ4kL9mN';
const secrets = [
  token,
  'query-token-value',
  'Bearer session-abc',
  'sid=cookie-value',
  'hunter2',
  '+2348000000000',
  '6.524379',
  '3.379206',
  '482913',
];

const lines: string[] = [];
let app: App;

beforeAll(async () => {
  app = await buildApp(loadConfig({ NODE_ENV: 'test', LOG_LEVEL: 'info' }), {
    checkReady: () => Promise.resolve(),
    logDestination: { write: (line: string) => lines.push(line) },
  });

  app.get('/api/recipient/:token', (request) => {
    const log = request.log.child({ deliveryCode: '482913' });
    log.info({ rider: { phone: '+2348000000000', lat: 6.524379, lng: 3.379206 } }, 'viewed');
    return { ok: true };
  });

  app.post('/api/test/sign-in', (request) => {
    request.log.info({ body: request.body }, 'sign-in attempt');
    throw Object.assign(new Error('failed'), { statusCode: 500, password: 'hunter2' });
  });

  app.get(
    '/api/test/broken',
    { schema: { response: { 200: z.object({ id: z.string() }) } } },
    () => ({ id: 1 }) as unknown as { id: string },
  );

  await app.ready();

  await app.inject({
    method: 'GET',
    url: `/api/recipient/${token}?token=query-token-value&page=2`,
    headers: { authorization: 'Bearer session-abc', cookie: 'sid=cookie-value' },
  });
  await app.inject({
    method: 'POST',
    url: '/api/test/sign-in',
    payload: { phone: '+2348000000000', password: 'hunter2' },
  });
  await app.inject({ method: 'GET', url: `/api/test/broken?token=${token}` });
});
afterAll(() => app.close());

describe('API logs', () => {
  it('contain no tokens, sign-in details, contacts, coordinates or codes', () => {
    const output = lines.join('');
    expect(lines.length).toBeGreaterThan(5);
    for (const secret of secrets) {
      expect(output).not.toContain(secret);
    }
  });

  it('keep what is needed to follow a request', () => {
    const entries = lines.map((line) => JSON.parse(line) as Record<string, unknown>);
    expect(entries).toContainEqual(
      expect.objectContaining({
        service: 'api',
        req: {
          method: 'GET',
          url: '/api/recipient/[REDACTED]?token=[REDACTED]&page=2',
          route: '/api/recipient/:token',
        },
      }),
    );
    expect(entries).toContainEqual(expect.objectContaining({ res: { statusCode: 200 } }));
    expect(entries).toContainEqual(
      expect.objectContaining({ msg: 'viewed', reqId: 'req-1', deliveryCode: '[REDACTED]' }),
    );
    expect(entries).toContainEqual(
      expect.objectContaining({
        msg: 'response does not match its schema',
        // The type provider reports the route URL, already without the query string.
        url: '/api/test/broken',
      }),
    );
    expect(entries.every((entry) => !('hostname' in entry))).toBe(true);
  });
});
