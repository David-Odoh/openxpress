// One Pino logger setup for the API and the worker, with the privacy rules applied.
//
// Pino runs formatters.log before the serializers, and child-logger bindings skip
// formatters.log entirely (pino applies formatters.bindings only to the root logger). So
// scrubbing happens in three places: formatters.log, the req/res/err serializers, and a
// wrapped child() that every descendant logger inherits.
import {
  pino,
  stdSerializers,
  type Bindings,
  type ChildLoggerOptions,
  type DestinationStream,
  type Logger,
} from 'pino';

import type { Config } from '../config.ts';
import { scrub, scrubFields } from './scrub.ts';
import { sanitizeUrl } from './url.ts';

export interface CreateLoggerOptions {
  /** Service name added to every line, e.g. "api" or "worker". */
  readonly name: string;
  /** Where to write; stdout by default. Tests pass an in-memory stream. */
  readonly destination?: DestinationStream;
}

// Fields with their own serializer below; the log formatter leaves them to it.
const SERIALIZED = new Set(['req', 'res', 'err']);

interface LoggedRequest {
  method?: string;
  url?: string;
  routeOptions?: { url?: string };
}

interface LoggedReply {
  statusCode?: number;
}

export function createLogger(config: Config, options: CreateLoggerOptions): Logger {
  const logger = pino(
    {
      level: config.logLevel,
      // No hostname: in a container it's only the container ID.
      base: { service: options.name, pid: process.pid },
      formatters: {
        log: (object) => scrubFields(object, SERIALIZED),
      },
      serializers: {
        // No headers, body or client IP. Caddy keeps the access log (task 10.5).
        req: (req: LoggedRequest) => ({
          method: req.method,
          url: req.url === undefined ? undefined : sanitizeUrl(req.url),
          route: req.routeOptions?.url,
        }),
        res: (res: LoggedReply) => ({ statusCode: res.statusCode }),
        err: (err: Error) => scrub(withoutQueryParams(stdSerializers.err(err))),
      },
    },
    options.destination,
  );

  // Children are created with Object.create(parent), so this override is inherited by
  // every descendant, including Fastify's per-request loggers. It runs with each child
  // as `this`, so a child keeps its parent's bindings.
  // eslint-disable-next-line @typescript-eslint/unbound-method
  const child = logger.child;
  function scrubbingChild<L extends string = never>(
    this: Logger,
    bindings: Bindings,
    childOptions?: ChildLoggerOptions<L>,
  ): Logger<L> {
    return Reflect.apply(child, this, [scrubFields(bindings, SERIALIZED), childOptions]);
  }
  logger.child = scrubbingChild;
  return logger;
}

// Drizzle query errors put the query's parameter values in the message (and so in the
// stack): "Failed query: ...\nparams: +2348000000000,...". Those values can be private.
const QUERY_PARAMS = /\nparams: .*$/gm;

function withoutQueryParams<T extends { message: string; stack?: string }>(err: T): T {
  if (!err.message.includes('\nparams: ')) return err;
  return {
    ...err,
    message: err.message.replace(QUERY_PARAMS, '\nparams: [REDACTED]'),
    stack: err.stack?.replace(QUERY_PARAMS, '\nparams: [REDACTED]'),
  };
}
