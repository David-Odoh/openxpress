# openxpress

Self-hosted last-mile delivery platform for small courier companies. Each company runs its own copy on one VPS with Docker Compose. See [project-scope.md](project-scope.md), [tech-stack.md](tech-stack.md) and [implementation-plan.md](implementation-plan.md).

## Structure

| Path                 | Contents                                            |
| -------------------- | --------------------------------------------------- |
| `apps/api`           | Fastify API, worker and business modules            |
| `apps/web`           | Next.js admin, recipient, business and public pages |
| `apps/rider`         | Expo Android rider app                              |
| `packages/contracts` | Client-safe Zod schemas and generated API client    |
| `packages/db`        | Drizzle schema and migrations (server only)         |
| `infra`              | Docker Compose, Caddy, backup and restore files     |
| `docs`               | Self-hosting and operations guides                  |

## Getting started

Requires Node.js 24 (see `.nvmrc`). pnpm is pinned through Corepack.

```sh
corepack enable
pnpm install
```

## Local development with Docker

Requires Docker with Compose v2.20 or later.

```sh
pnpm dev:secrets   # once: creates random dev secrets in infra/secrets/ (git-ignored)
pnpm dev:up        # builds and starts PostgreSQL, API, worker, web and Caddy
```

| URL                               | What                                                                                          |
| --------------------------------- | --------------------------------------------------------------------------------------------- |
| https://localhost:8443            | Web, through Caddy with a local certificate                                                   |
| https://localhost:8443/api/health | API health check                                                                              |
| http://localhost:8080             | Same routes over plain HTTP, for the rider dev build on a phone (`http://<your LAN IP>:8080`) |
| `127.0.0.1:5432`                  | PostgreSQL (database and user `openxpress`, password in `infra/secrets/postgres_password`)    |

Source code is mounted into the containers and reloads on change. Ports can be changed with `HTTPS_PORT`, `HTTP_PORT` and `POSTGRES_PORT`. See [infra/README.md](infra/README.md) for trusting the local certificate and resetting data.

## Scripts

Run from the repository root:

| Command                                                | What it does                                                |
| ------------------------------------------------------ | ----------------------------------------------------------- |
| `pnpm check`                                           | Everything CI runs: format check, lint, typecheck and tests |
| `pnpm lint` / `pnpm lint:fix`                          | ESLint with type-aware rules, no warnings allowed           |
| `pnpm format` / `pnpm format:check`                    | Prettier                                                    |
| `pnpm typecheck`                                       | `tsc --noEmit` for the root configs and every workspace     |
| `pnpm test` / `pnpm test:watch` / `pnpm test:coverage` | Vitest, one project per workspace                           |

TypeScript settings are shared through `tsconfig.base.json` (no Node globals, for browser and app code) and `tsconfig.node.json` (adds Node types, for the API and database packages).

## License

[MIT](LICENSE) © OpenXpress Foundation (BluRaft Limited)
