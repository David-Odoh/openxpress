// Technical configuration from environment variables; secrets from mounted files (tech-stack §5).
// Company settings (branding, limits, etc.) live in the database instead (task 1.10).
import { readFileSync } from 'node:fs';
import { z } from 'zod';

const port = z.coerce.number().int().min(1).max(65_535);

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().min(1).default('0.0.0.0'),
  PORT: port.default(3001),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  DATABASE_HOST: z.string().min(1).default('localhost'),
  DATABASE_PORT: port.default(5432),
  DATABASE_NAME: z.string().min(1).default('openxpress'),
  DATABASE_USER: z.string().min(1).default('openxpress'),
  DATABASE_PASSWORD_FILE: z.string().min(1).optional(),
});

export interface Config {
  readonly env: 'development' | 'test' | 'production';
  readonly host: string;
  readonly port: number;
  readonly logLevel: 'fatal' | 'error' | 'warn' | 'info' | 'debug' | 'trace' | 'silent';
  readonly database: {
    readonly host: string;
    readonly port: number;
    readonly name: string;
    readonly user: string;
    readonly password: string | undefined;
  };
}

export class ConfigError extends Error {
  override name = 'ConfigError';
}

/** Reads a mounted secret file. Error messages name the file, never its contents. */
export function readSecretFile(
  path: string,
  readFile: (path: string) => string = readUtf8,
): string {
  let contents: string;
  try {
    contents = readFile(path);
  } catch (error) {
    throw new ConfigError(`Cannot read secret file ${path}`, { cause: error });
  }
  const secret = contents.replace(/\r?\n$/, '');
  if (secret.length === 0) {
    throw new ConfigError(`Secret file ${path} is empty`);
  }
  return secret;
}

function readUtf8(path: string): string {
  return readFileSync(path, 'utf8');
}

export function loadConfig(
  env: Readonly<Record<string, string | undefined>> = process.env,
  readFile?: (path: string) => string,
): Config {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    // List the bad variables only; never echo their values.
    const keys = [...new Set(result.error.issues.map((issue) => issue.path.join('.')))];
    throw new ConfigError(`Invalid environment variables: ${keys.join(', ')}`);
  }
  const e = result.data;

  return Object.freeze({
    env: e.NODE_ENV,
    host: e.HOST,
    port: e.PORT,
    logLevel: e.LOG_LEVEL,
    database: Object.freeze({
      host: e.DATABASE_HOST,
      port: e.DATABASE_PORT,
      name: e.DATABASE_NAME,
      user: e.DATABASE_USER,
      password:
        e.DATABASE_PASSWORD_FILE === undefined
          ? undefined
          : readSecretFile(e.DATABASE_PASSWORD_FILE, readFile),
    }),
  });
}
