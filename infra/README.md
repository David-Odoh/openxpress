# infra

Docker Compose, Caddy, and backup and restore files (pgBackRest) for running one company's copy of openxpress on a single VPS.

## Local development stack

`docker-compose.yml` is the local development stack; the root `compose.yaml` includes it so `docker compose` works from the repository root. Production configuration (HTTPS on a real domain, log rules, pgBackRest) comes in task 10.5.

| Service    | What it runs                                                                    |
| ---------- | ------------------------------------------------------------------------------- |
| `postgres` | PostgreSQL 18, data in the `postgres_data` volume, port bound to 127.0.0.1 only |
| `deps`     | Installs Linux dependencies into `node_modules` volumes, then exits             |
| `api`      | `apps/api` in watch mode on port 3001 (placeholder until task 1.4)              |
| `worker`   | `apps/api` worker in watch mode (placeholder until task 1.7)                    |
| `web`      | `apps/web` on port 3000 (placeholder until task 1.12)                           |
| `caddy`    | Routes `/api/*` to the API and everything else to web                           |

The API, worker and web containers use `docker/dev.Dockerfile`: Node 24 and the pinned pnpm, with the repository bind-mounted at `/app`. Their `node_modules` folders are Docker volumes, so Linux and macOS dependencies never mix.

### Secrets

Secrets are files in `infra/secrets/`, mounted into containers at `/run/secrets/<name>`, never environment variables. The folder is git-ignored. `pnpm dev:secrets` creates any missing ones and never overwrites existing ones.

| File                | Used by                     |
| ------------------- | --------------------------- |
| `postgres_password` | `postgres`, `api`, `worker` |

### Trusting the local HTTPS certificate

Caddy signs `https://localhost` with its own local certificate authority, kept in the `caddy_data` volume. To stop browser warnings on macOS, trust its root certificate once:

```sh
docker compose cp caddy:/data/caddy/pki/authorities/local/root.crt ./caddy-local-root.crt
sudo security add-trusted-cert -d -r trustRoot -k /Library/Keychains/System.keychain caddy-local-root.crt
rm caddy-local-root.crt
```

### Common commands

```sh
docker compose logs -f api worker      # follow logs
docker compose exec postgres psql -U openxpress
docker compose run --rm deps           # reinstall dependencies after the lockfile changes
docker compose down                    # stop and remove containers (data is kept)
docker compose down -v                 # also delete the database and node_modules volumes
```
