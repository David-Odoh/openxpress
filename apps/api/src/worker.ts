// Placeholder worker so `docker compose up` works before task 1.7 adds pg-boss.
const keepAlive = setInterval(() => undefined, 60_000);

process.stdout.write('worker placeholder started\n');

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    clearInterval(keepAlive);
    process.exit(0);
  });
}
