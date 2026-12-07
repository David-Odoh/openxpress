#!/usr/bin/env sh
# Creates random secret files for local development in infra/secrets/.
# Existing files are kept, so running this again never changes a working setup.
set -eu

dir="$(cd "$(dirname "$0")/.." && pwd)/secrets"
mkdir -p "$dir"
chmod 700 "$dir"

create() {
  file="$dir/$1"
  if [ -f "$file" ]; then
    echo "kept    infra/secrets/$1"
  else
    openssl rand -hex 32 | tr -d '\n' > "$file"
    # Readable inside containers (e.g. by the postgres user); the folder itself stays private.
    chmod 644 "$file"
    echo "created infra/secrets/$1"
  fi
}

create postgres_password
