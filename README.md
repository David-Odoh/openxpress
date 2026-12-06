# openxpress

Self-hosted last-mile delivery platform for small courier companies. Each company runs its own copy on one VPS with Docker Compose. See [project-scope.md](project-scope.md), [tech-stack.md](tech-stack.md) and [implementation-plan.md](implementation-plan.md).

## Structure

| Path | Contents |
|---|---|
| `apps/api` | Fastify API, worker and business modules |
| `apps/web` | Next.js admin, recipient, business and public pages |
| `apps/rider` | Expo Android rider app |
| `packages/contracts` | Client-safe Zod schemas and generated API client |
| `packages/db` | Drizzle schema and migrations (server only) |
| `infra` | Docker Compose, Caddy, backup and restore files |
| `docs` | Self-hosting and operations guides |

## Getting started

Requires Node.js 24 (see `.nvmrc`). pnpm is pinned through Corepack.

```sh
corepack enable
pnpm install
```

## License

[MIT](LICENSE) © OpenXpress Foundation (BluRaft Limited)
