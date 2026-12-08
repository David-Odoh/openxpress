import { describe, expect, it } from 'vitest';

import { ConfigError, loadConfig, readSecretFile } from '../src/config.ts';

describe('loadConfig', () => {
  it('applies defaults for local development', () => {
    const config = loadConfig({});
    expect(config).toMatchObject({
      env: 'development',
      host: '0.0.0.0',
      port: 3001,
      logLevel: 'info',
      database: { host: 'localhost', port: 5432, name: 'openxpress', user: 'openxpress' },
    });
    expect(config.database.password).toBeUndefined();
    expect(Object.isFrozen(config)).toBe(true);
  });

  it('reads values from the environment', () => {
    const config = loadConfig({ NODE_ENV: 'production', PORT: '8000', DATABASE_HOST: 'postgres' });
    expect(config.env).toBe('production');
    expect(config.port).toBe(8000);
    expect(config.database.host).toBe('postgres');
  });

  it('names invalid variables without echoing their values', () => {
    const load = () => loadConfig({ PORT: 'not-a-port-xyz', NODE_ENV: 'staging' });
    expect(load).toThrow(ConfigError);
    expect(load).toThrow(/PORT/);
    expect(load).toThrow(/NODE_ENV/);
    expect(load).not.toThrow(/not-a-port-xyz|staging/);
  });

  it('reads the database password from its secret file', () => {
    const config = loadConfig({ DATABASE_PASSWORD_FILE: '/run/secrets/pg' }, (path) => {
      expect(path).toBe('/run/secrets/pg');
      return 's3cret\n';
    });
    expect(config.database.password).toBe('s3cret');
  });
});

describe('readSecretFile', () => {
  it('reports a missing file without leaking anything else', () => {
    const read = () =>
      readSecretFile('/missing', () => {
        throw new Error('ENOENT');
      });
    expect(read).toThrow(new ConfigError('Cannot read secret file /missing'));
  });

  it('rejects an empty file', () => {
    expect(() => readSecretFile('/empty', () => '\n')).toThrow(/is empty/);
  });

  it('keeps inner whitespace and removes only the final newline', () => {
    expect(readSecretFile('/s', () => ' a b \r\n')).toBe(' a b ');
  });
});
