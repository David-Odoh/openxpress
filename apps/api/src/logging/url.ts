// Removes tokens from URLs before they are logged (tech-stack §4.5 "Token URLs").

import { REDACTED } from './scrub.ts';

/** Paths whose next segment is a secret token. Add new token routes here (tasks 4.7, 9.x). */
export const TOKEN_PATH_PREFIXES: readonly string[] = ['/api/recipient/', '/api/business/'];

/** Query parameters whose values are safe to log. Every other value is hidden. */
export const SAFE_QUERY_PARAMS: ReadonlySet<string> = new Set([
  'page',
  'limit',
  'cursor',
  'sort',
  'order',
  'status',
]);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Long random-looking segments are hidden even outside known token routes.
const TOKEN_LIKE = /^[A-Za-z0-9_-]{32,}$/;

export function sanitizeUrl(url: string): string {
  let parsed: URL;
  try {
    parsed = new URL(url, 'http://localhost');
  } catch {
    return '[UNPARSEABLE]';
  }

  const segments = parsed.pathname.split('/');
  const path = segments
    .map((segment, i) => {
      const before = `${segments.slice(0, i).join('/')}/`;
      const afterTokenPrefix = TOKEN_PATH_PREFIXES.includes(before);
      const tokenLike = TOKEN_LIKE.test(segment) && !UUID.test(segment);
      return segment !== '' && (afterTokenPrefix || tokenLike) ? REDACTED : segment;
    })
    .join('/');

  const query = [...parsed.searchParams.keys()]
    .filter((key, i, keys) => keys.indexOf(key) === i)
    .flatMap((key) =>
      parsed.searchParams
        .getAll(key)
        .map((value) => `${key}=${SAFE_QUERY_PARAMS.has(key) ? value : REDACTED}`),
    )
    .join('&');

  return query === '' ? path : `${path}?${query}`;
}
