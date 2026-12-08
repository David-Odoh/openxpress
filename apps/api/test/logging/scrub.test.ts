import { describe, expect, it } from 'vitest';

import { isSensitiveKey, REDACTED, scrub } from '../../src/logging/scrub.ts';

describe('isSensitiveKey', () => {
  it.each([
    'password',
    'newPassword',
    'password_hash',
    'clientSecret',
    'linkToken',
    'refresh-token',
    'otp',
    'emailOtp',
    'apiKey',
    'authorization',
    'cookie',
    'set-cookie',
    'sessionId',
    'deliveryCode',
    'handoff_code',
    'adminCode',
    'phone',
    'recipientPhone',
    'phone_number',
    'email',
    'contactName',
    'dropoffAddress',
    'lat',
    'pickupLat',
    'lng',
    'longitude',
    'coordinates',
    'lastLocation',
    'geo',
    'dropoffPin',
    'body',
    'detail',
    'params',
  ])('hides %s', (key) => {
    expect(isSensitiveKey(key)).toBe(true);
  });

  it.each(['code', 'statusCode', 'errorCode', 'id', 'status', 'orderId', 'message', 'reqId'])(
    'keeps %s',
    (key) => {
      expect(isSensitiveKey(key)).toBe(false);
    },
  );
});

describe('scrub', () => {
  it('hides sensitive values at any depth, including in arrays', () => {
    const input = {
      orderId: 'ord_1',
      rider: { name: 'Ada', phone: '+2348000000000', location: { lat: 6.5, lng: 3.3 } },
      attempts: [{ number: 1, recipient: { email: 'a@b.c' } }],
    };
    expect(scrub(input)).toEqual({
      orderId: 'ord_1',
      rider: { name: 'Ada', phone: REDACTED, location: REDACTED },
      attempts: [{ number: 1, recipient: { email: REDACTED } }],
    });
  });

  it('does not change the original object', () => {
    const input = { password: 'x', nested: { token: 'y' } };
    scrub(input);
    expect(input).toEqual({ password: 'x', nested: { token: 'y' } });
  });

  it('keeps error details but scrubs their extra fields and cause', () => {
    const cause = Object.assign(new Error('db failed'), { code: '23505', detail: 'phone=+234' });
    const error = Object.assign(new Error('save failed', { cause }), { deliveryCode: '123456' });
    const out = scrub(error) as Record<string, unknown>;
    expect(out).toMatchObject({
      type: 'Error',
      message: 'save failed',
      deliveryCode: REDACTED,
      cause: { message: 'db failed', code: '23505', detail: REDACTED },
    });
    expect(out['stack']).toEqual(expect.any(String));
  });

  it('handles circular references and repeated objects', () => {
    const shared = { ok: true };
    const input: Record<string, unknown> = { a: shared, b: shared };
    input['self'] = input;
    expect(scrub(input)).toEqual({ a: { ok: true }, b: { ok: true }, self: '[Circular]' });
  });

  it('stops at a maximum depth', () => {
    let deep: Record<string, unknown> = { password: 'x' };
    for (let i = 0; i < 20; i++) deep = { next: deep };
    expect(JSON.stringify(scrub(deep))).not.toContain('"x"');
    expect(JSON.stringify(scrub(deep))).toContain('[Truncated]');
  });

  it('passes through primitives, null and dates', () => {
    const date = new Date(0);
    expect(scrub('text')).toBe('text');
    expect(scrub(null)).toBeNull();
    expect(scrub({ at: date })).toEqual({ at: date });
  });
});
