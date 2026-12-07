# Development image for the API, worker and web containers.
# Source code is bind-mounted at /app; this image only provides Node and pnpm.
FROM node:24.23.0-trixie-slim

ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
    CI=true

WORKDIR /app

# Install the pnpm version pinned in package.json "packageManager".
COPY package.json ./
RUN corepack enable && corepack install
