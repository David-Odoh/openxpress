import { describe, expect, it } from 'vitest';

import { sanitizeUrl } from '../../src/logging/url.ts';

const token = 'Zq3x9_Lk2-8hT4mN0pR7sV1wY5aC6dE8fG2hJ4kL9mN'; // 43 chars, like base64url(32 bytes)

describe('sanitizeUrl', () => {
  it('hides the token in recipient and business link paths', () => {
    expect(sanitizeUrl('/api/recipient/abc123/status')).toBe('/api/recipient/[REDACTED]/status');
    expect(sanitizeUrl('/api/business/short')).toBe('/api/business/[REDACTED]');
  });

  it('hides long random segments on any route', () => {
    expect(sanitizeUrl(`/r/${token}`)).toBe('/r/[REDACTED]');
  });

  it('keeps UUIDs and normal segments', () => {
    const id = '0b6f3c1e-8a5d-4c2b-9e7f-1a2b3c4d5e6f';
    expect(sanitizeUrl(`/api/orders/${id}/history`)).toBe(`/api/orders/${id}/history`);
  });

  it('keeps only allowlisted query values', () => {
    expect(sanitizeUrl(`/api/orders?page=2&status=DELIVERED&token=${token}&q=ada&page=3`)).toBe(
      '/api/orders?page=2&page=3&status=DELIVERED&token=[REDACTED]&q=[REDACTED]',
    );
  });

  it('accepts absolute URLs and keeps only path and query', () => {
    expect(sanitizeUrl(`https://x.test/api/recipient/${token}?otp=1`)).toBe(
      '/api/recipient/[REDACTED]?otp=[REDACTED]',
    );
  });

  it('returns a marker for URLs that cannot be parsed', () => {
    expect(sanitizeUrl('http://[bad')).toBe('[UNPARSEABLE]');
  });
});
