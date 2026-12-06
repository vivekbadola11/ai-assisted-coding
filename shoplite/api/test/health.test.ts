import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { startTestServer, type TestServer } from './helpers.ts';

describe('health check API (SHOP-100)', () => {
  let server: TestServer;
  beforeEach(async () => {
    server = await startTestServer();
  });
  afterEach(async () => {
    await server.close();
  });

  it('returns 200 with db ok when the database answers', async () => {
    const res = await server.request('GET', '/api/health');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { status: 'ok', db: 'ok' });
  });

  it('returns 503 with db error when the database query fails', async () => {
    server.db.close();
    const res = await server.request('GET', '/api/health');
    assert.equal(res.status, 503);
    assert.deepEqual(res.body, { status: 'error', db: 'error' });
  });
});
