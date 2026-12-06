import type { Deps } from '../app.ts';
import type { Router } from '../http/router.ts';

/** SHOP-100: load balancer health check. No auth, no customer data. */
export function registerHealthRoutes(router: Router<Deps>): void {
  router.get('/api/health', (_req, { db }) => {
    try {
      db.prepare('SELECT 1').get();
      return { status: 200, body: { status: 'ok', db: 'ok' } };
    } catch {
      return { status: 503, body: { status: 'error', db: 'error' } };
    }
  });
}
