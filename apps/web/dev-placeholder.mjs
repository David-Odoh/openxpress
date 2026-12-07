// Placeholder web server so `docker compose up` works before task 1.12 adds Next.js.
// Delete this file when the Next.js app is created.
import { createServer } from 'node:http';

const port = Number(process.env.PORT ?? '3000');

const server = createServer((_req, res) => {
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end('<!doctype html><title>openxpress</title><p>openxpress web placeholder</p>');
});

server.listen(port, () => {
  process.stdout.write(`web placeholder listening on port ${String(port)}\n`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    server.close(() => process.exit(0));
  });
}
