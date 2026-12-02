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
  const { isProduction, siteUrl } = require('@/lib/env').env as typeof import('@/lib/env').env;

  if (isProduction && siteUrl.includes('localhost')) {
    logger.warn('NEXT_PUBLIC_SITE_URL still points at localhost', { siteUrl });
  }
  logger.info('server started', { runtime: process.env.NEXT_RUNTIME ?? 'nodejs' });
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
