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
