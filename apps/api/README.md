# @openxpress/api

Fastify API and pg-boss worker, built from one codebase and run as separate processes. Business rules live in `src/modules/<area>/` and don't depend on Fastify, Drizzle or providers (tech-stack §4.1).

## Running

Node runs the TypeScript files directly, so there's no build step. Relative imports keep their `.ts` extension.

```sh
pnpm --filter @openxpress/api dev              # API on port 3001
pnpm --filter @openxpress/api openapi:generate # write openapi.json
pnpm --filter @openxpress/api db:migrate       # apply database migrations
```

In Docker Compose the API is served at `https://localhost:8443/api/*` through Caddy.

## Configuration

Technical settings come from environment variables, and secrets from mounted files (`*_FILE`). Company settings are kept in the database. Invalid variables stop the process at startup, and the error names the variables but not their values.

| Variable                          | Default                     |
| --------------------------------- | --------------------------- |
| `NODE_ENV`                        | `development`               |
| `HOST` / `PORT`                   | `0.0.0.0` / `3001`          |
| `LOG_LEVEL`                       | `info`                      |
| `DATABASE_HOST` / `DATABASE_PORT` | `localhost` / `5432`        |
| `DATABASE_NAME` / `DATABASE_USER` | `openxpress` / `openxpress` |
| `DATABASE_PASSWORD_FILE`          | none                        |

## Routes and schemas

- Every route is under `/api`. It declares Zod schemas for its input and for each response. Fields a response schema doesn't declare are removed (see `test/response-schema.test.ts`). This is a second safeguard and doesn't replace access checks.
- Errors use one shape: `{ "error": { "code", "message", "issues"? } }`. Responses with a 5xx status never include internal details.
- `GET /api/health` is a liveness check. `GET /api/health/ready` also checks the database and returns 503 when it can't be reached; Docker Compose uses it. `GET /api/openapi.json` serves the OpenAPI 3.1 document, and the committed copy is `openapi.json`.

## Logging rules

The API and the worker use one Pino setup (`src/logging/logger.ts`). It writes JSON lines to stdout and applies these privacy rules (tech-stack §4.5, §4.10, §4.11):

- **Structured fields are scrubbed by key name** at any depth, including child-logger bindings and error properties. Hidden keys cover passwords, secrets, tokens, OTPs, API keys, authorization and cookies, sessions, and secret codes (`deliveryCode`, `handoffCode`... but not `code` or `statusCode`). They also cover phones, emails, contacts and addresses, coordinates (`lat`, `lng`, `*Pin`, `location`...), request `body`, PostgreSQL error `detail`, and query `params`. Drizzle query errors also have the `params: …` line removed from their message and stack. See `src/logging/scrub.ts`.
- **Name fields after what they hold**, such as `recipientPhone`, `linkToken` or `pickupLat`, so the rules can find them.
- **Never put private values in the message string.** Only structured fields can be scrubbed: `log.info({ orderId }, 'code checked')`, not ``log.info(`code ${code} checked`)``.
- **Request logs** contain the method, route and sanitized URL only. They have no headers, body or client IP. In URLs, the segment after a token route is hidden, and so is any long random-looking segment. Every query value is hidden unless its parameter is on the allowlist (`page`, `limit`, `cursor`, `sort`, `order`, `status`). When you add a route that carries a token in its path, add its prefix to `TOKEN_PATH_PREFIXES` in `src/logging/url.ts`.
