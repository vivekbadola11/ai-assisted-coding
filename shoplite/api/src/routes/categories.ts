import type { Deps } from '../app.ts';
import type { Router } from '../http/router.ts';

/** SHOP-111: categories for the web filter bar. Counts active products only. */
export function registerCategoryRoutes(router: Router<Deps>): void {
  router.get('/api/categories', (_req, { db }) => {
    const rows = db
      .prepare(
        `SELECT c.slug, c.name, COUNT(p.id) AS productCount
         FROM categories c LEFT JOIN products p ON p.category_id = c.id AND p.active = 1
         GROUP BY c.id
         ORDER BY c.name`,
      )
      .all() as { slug: string; name: string; productCount: number }[];
    return { status: 200, body: rows.map((row) => ({ slug: row.slug, name: row.name, productCount: row.productCount })) };
  });
}
