# @openxpress/api

Fastify API and pg-boss worker, built from one codebase and run as separate processes. Business rules live in `src/modules/<area>/` and don't depend on Fastify, Drizzle or providers (tech-stack §4.1).

Set up in implementation-plan tasks 1.4 (API skeleton), 1.7 (worker) and 1.8–1.10 (core helpers, crypto, settings).
