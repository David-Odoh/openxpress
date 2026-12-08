// Removes private values from anything about to be logged (tech-stack §4.5, §4.10, §4.11):
// codes, tokens, OTPs, passwords, sign-in details, contacts, addresses, coordinates and
// request bodies. Matching is by key name, so name fields after what they hold
// (deliveryCode, linkToken, recipientPhone, pickupLat...). Never put such values in the
// log message string itself: only structured fields can be scrubbed.

export const REDACTED = '[REDACTED]';

const MAX_DEPTH = 8;

// Normalized key (lowercase, no "_" or "-") contains one of these.
const CONTAINS = [
  // Secrets and sign-in details
  'password',
  'passwd',
  'secret',
  'token',
  'otp',
  'apikey',
  'authorization',
  'cookie',
  'session',
  // Contact details
  'phone',
  'email',
  'contact',
  'address',
  // Coordinates
  'coord',
  'location',
  'geo',
];

// Normalized key ends with one of these (pickupLat, dropoffPin, ...).
const ENDS_WITH = ['lat', 'lng', 'lon', 'latitude', 'longitude', 'pin', 'code'];

// Keys that match a rule above but are safe: error and HTTP status codes.
const ALLOWED = new Set(['code', 'statuscode', 'errorcode']);

// Exact keys: request bodies are never logged; PostgreSQL error details contain row values;
// query errors carry the query's parameter values.
const EXACT = new Set(['body', 'detail', 'params']);

export function isSensitiveKey(key: string): boolean {
  const k = key.toLowerCase().replace(/[_-]/g, '');
  if (ALLOWED.has(k)) return false;
  if (EXACT.has(k)) return true;
  return CONTAINS.some((part) => k.includes(part)) || ENDS_WITH.some((end) => k.endsWith(end));
}

/** Returns a scrubbed copy; the input is never changed. */
export function scrub(value: unknown): unknown {
  return scrubValue(value, 0, new WeakSet());
}

/** Scrubs every field of a log object except `skip` (fields handled by their own serializer). */
export function scrubFields(
  object: Record<string, unknown>,
  skip: ReadonlySet<string> = new Set(),
): Record<string, unknown> {
  const seen = new WeakSet<object>([object]);
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(object)) {
    if (skip.has(key)) out[key] = value;
    else out[key] = isSensitiveKey(key) ? REDACTED : scrubValue(value, 1, seen);
  }
  return out;
}

function scrubValue(value: unknown, depth: number, seen: WeakSet<object>): unknown {
  if (value === null || typeof value !== 'object') return value;
  if (seen.has(value)) return '[Circular]';
  if (depth >= MAX_DEPTH) return '[Truncated]';
  seen.add(value);

  try {
    if (Array.isArray(value)) return value.map((item) => scrubValue(item, depth + 1, seen));
    if (value instanceof Date) return value;

    const out: Record<string, unknown> = {};
    if (value instanceof Error) {
      // Error fields aren't enumerable; keep the useful ones.
      out['type'] = value.name;
      out['message'] = value.message;
      if (value.stack !== undefined) out['stack'] = value.stack;
      if (value.cause !== undefined) out['cause'] = scrubValue(value.cause, depth + 1, seen);
    }
    for (const [key, item] of Object.entries(value)) {
      out[key] = isSensitiveKey(key) ? REDACTED : scrubValue(item, depth + 1, seen);
    }
    return out;
  } finally {
    // Only ancestors count as circular; the same object may appear twice side by side.
    seen.delete(value);
  }
}
