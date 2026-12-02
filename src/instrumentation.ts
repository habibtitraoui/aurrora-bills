import type { Instrumentation } from 'next';
import { logger } from '@/lib/logger';

/**
 * Next.js instrumentation hooks.
 *
 * `register` runs once per server instance before the first request: it is the
 * place to warn about missing configuration (readiness visibility) without
 * crashing a rendering worker.
 *
 * `onRequestError` is the single funnel for errors that escape a route handler,
 * a server action or a server render. Without it, those errors only reach the
 * platform's raw stdout with no route, no request id and no redaction.
 */
export function register() {
  const { assertEnv, env } = require('@/lib/env') as typeof import('@/lib/env');

  // Fail the deployment, not the first checkout: a missing DATABASE_URL or a
  // 10-character AUTH_SECRET must stop the process here.
  const { warnings } = assertEnv();
  for (const warning of warnings) logger.warn(warning);
  logger.info('server started', {
    runtime: process.env.NEXT_RUNTIME ?? 'nodejs',
    production: env.isProduction,
    storage: env.storageProvider,
    email: Boolean(env.smtp.host),
  });
}

export const onRequestError: Instrumentation.onRequestError = (error, request, context) => {
  logger.error('request failed', error, {
    route: context.routePath,
    routeType: context.routeType,
    routerKind: context.routerKind,
    method: request.method,
    path: request.path.split('?')[0],
  });
};
