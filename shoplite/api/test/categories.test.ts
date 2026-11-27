import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { startTestServer, type TestServer } from './helpers.ts';

describe('categories API (SHOP-111)', () => {
  let server: TestServer;
  before(async () => {
    server = await startTestServer();
  });
  after(async () => {
    await server.close();
  });

  it('lists categories sorted by name, counting only active products', async () => {
    const res = await server.request('GET', '/api/categories');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, [
      { slug: 'apparel', name: 'Apparel', productCount: 1 },
      { slug: 'kitchen', name: 'Kitchen', productCount: 27 },
    ]);
  });

  it('keeps a category with no active products, with a count of 0', async () => {
    server.db.prepare('UPDATE products SET active = 0 WHERE category_id = 1').run();
    const res = await server.request('GET', '/api/categories');
    assert.deepEqual(res.body[0], { slug: 'apparel', name: 'Apparel', productCount: 0 });
  });
});
