// Vitest globalSetup: starts one PostgreSQL container for the test run and migrates a
// template database. Each test file then copies the template (see createTestDatabase).
//
// Use it in a project's vitest.config.ts:
//   test: { globalSetup: ['@openxpress/db/testing/global-setup'] }
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import type { TestProject } from 'vitest/node';

import { createDatabase, createPool } from '../client.ts';
import { runMigrations } from '../migrate.ts';
import { TEMPLATE_DATABASE, type TestServer } from './shared.ts';

// Same image as infra/docker-compose.yml.
const IMAGE = 'postgres:18.7-trixie';

export default async function setup(project: TestProject): Promise<() => Promise<void>> {
  let container: StartedPostgreSqlContainer;
  try {
    container = await new PostgreSqlContainer(IMAGE).start();
  } catch (error) {
    throw new Error(
      'Could not start the PostgreSQL test container. Database tests need Docker: start Docker and run the tests again.',
      { cause: error },
    );
  }

  const server: TestServer = {
    host: container.getHost(),
    port: container.getPort(),
    user: container.getUsername(),
    password: container.getPassword(),
    adminDatabase: container.getDatabase(),
  };

  const admin = createPool({
    ...server,
    database: server.adminDatabase,
    applicationName: 'test-setup',
  });
  await admin.query(`CREATE DATABASE ${TEMPLATE_DATABASE}`);
  await admin.end();

  const pool = createPool({
    ...server,
    database: TEMPLATE_DATABASE,
    applicationName: 'test-setup',
  });
  await runMigrations(createDatabase(pool));
  // A template can't be copied while anyone is connected to it.
  await pool.end();

  project.provide('testDatabaseServer', server);

  return async () => {
    await container.stop();
  };
}
