# @openxpress/api

Fastify API and pg-boss worker, built from one codebase and run as separate processes. Business rules live in `src/modules/<area>/` and don't depend on Fastify, Drizzle or providers (tech-stack §4.1).

## Running

Node runs the TypeScript files directly, so there's no build step. Relative imports keep their `.ts` extension.

```sh
pnpm --filter @openxpress/api dev              # API on port 3001
pnpm --filter @openxpress/api openapi:generate # write openapi.json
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
- `GET /api/health` is a liveness check. `GET /api/openapi.json` serves the OpenAPI 3.1 document, and the committed copy is `openapi.json`.
