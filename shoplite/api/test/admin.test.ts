import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { config } from '../src/config.ts';
import { startTestServer, type TestServer } from './helpers.ts';

const EXPORT = '/api/admin/customers/marketing-export.csv';

describe('marketing export (SHOP-107)', () => {
  let server: TestServer;
  const admin = () => ({ 'x-admin-token': config.adminToken });

  before(async () => {
    server = await startTestServer();
    // Fixture customer 1 has opted out. Add opted-in customers with phone + address set,
    // so the test proves those columns are left out, plus a name that needs CSV quoting.
    server.db.exec(`
      INSERT INTO customers (id, full_name, email, phone, address, marketing_opt_in, created_at) VALUES
        (2, 'Opted In', 'opted.in@example.com', '+91 00000 00002', 'Flat 2, Example Residency, Testpur 000102', 1, '2026-01-02T00:00:00.000Z'),
        (3, 'Comma, Name', 'comma.name@example.com', '+91 00000 00003', 'Flat 3, Example Residency, Testpur 000103', 1, '2026-01-03T00:00:00.000Z');
    `);
  });
  after(async () => {
    await server.close();
  });

  it('returns only opted-in customers, with only name and email', async () => {
    const res = await server.request('GET', EXPORT, undefined, admin());
    assert.equal(res.status, 200);
    assert.equal(res.body, ['full_name,email', 'Opted In,opted.in@example.com', '"Comma, Name",comma.name@example.com'].join('\n'));
  });

  it('never includes phone numbers, addresses or opted-out customers', async () => {
    const res = await server.request('GET', EXPORT, undefined, admin());
    assert.doesNotMatch(res.body, /\+91|Residency|Testpur/);
    assert.doesNotMatch(res.body, /test\.customer@example\.com/);
  });

  it('returns just the header when nobody has opted in', async () => {
    server.db.prepare('UPDATE customers SET marketing_opt_in = 0').run();
    const res = await server.request('GET', EXPORT, undefined, admin());
    assert.equal(res.status, 200);
    assert.equal(res.body, 'full_name,email');
    server.db.prepare('UPDATE customers SET marketing_opt_in = 1 WHERE id IN (2, 3)').run();
  });

  it('requires the admin token', async () => {
    assert.equal((await server.request('GET', EXPORT)).status, 401);
    assert.equal((await server.request('GET', EXPORT, undefined, { 'x-admin-token': 'wrong' })).status, 401);
  });
});
