import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { startTestServer, type TestServer } from './helpers.ts';

describe('orders API', () => {
  let server: TestServer;
  before(async () => {
    server = await startTestServer();
  });
  after(async () => {
    await server.close();
  });

  async function cartWith(items: { productId: number; quantity: number }[]) {
    const cart = (await server.request('POST', '/api/carts', { customerId: 1 })).body;
    for (const item of items) await server.request('POST', `/api/carts/${cart.id}/items`, item);
    return cart.id as number;
  }

  it('checks out a cart, records the order and reduces stock', async () => {
    const cartId = await cartWith([{ productId: 4, quantity: 2 }]);
    const res = await server.request('POST', '/api/orders', { cartId });
    assert.equal(res.status, 201);
    assert.equal(res.body.customerId, 1);
    assert.equal(res.body.items.length, 1);
    assert.match(res.body.paymentReference, /^pay_/);

    const product = server.db.prepare('SELECT stock FROM products WHERE id = 4').get() as { stock: number };
    assert.equal(product.stock, 18);
  });

  it('will not check out the same cart twice', async () => {
    const cartId = await cartWith([{ productId: 1, quantity: 1 }]);
    assert.equal((await server.request('POST', '/api/orders', { cartId })).status, 201);
    assert.equal((await server.request('POST', '/api/orders', { cartId })).status, 409);
  });

  it('rejects an empty cart', async () => {
    const cartId = await cartWith([]);
    const res = await server.request('POST', '/api/orders', { cartId });
    assert.equal(res.status, 400);
  });

  describe('minimum order value (SHOP-113)', () => {
    before(() => {
      server.db
        .prepare(
          "INSERT INTO products (id, sku, name, category_id, price, stock, active, created_at) VALUES (900, 'T-900', 'Gift Box', 2, 299, 10, 1, '2026-01-05T00:00:00.000Z')",
        )
        .run();
    });

    it('refuses an order below ₹299 and takes no stock', async () => {
      const cartId = await cartWith([{ productId: 4, quantity: 1 }]); // ₹249.50
      const res = await server.request('POST', '/api/orders', { cartId });
      assert.equal(res.status, 400);
      assert.equal(res.body.error, 'Minimum order value is ₹299');

      const product = server.db.prepare('SELECT stock FROM products WHERE id = 4').get() as { stock: number };
      assert.equal(product.stock, 18, 'stock is unchanged since the first test');
    });

    it('accepts an order of exactly ₹299', async () => {
      const cartId = await cartWith([{ productId: 900, quantity: 1 }]);
      const res = await server.request('POST', '/api/orders', { cartId });
      assert.equal(res.status, 201);
    });

    it('counts the coupon: ₹318 with SAVE10 is ₹286.20 and is refused', async () => {
      const cartId = await cartWith([
        { productId: 5, quantity: 1 },
        { productId: 6, quantity: 1 },
        { productId: 7, quantity: 1 },
      ]);
      await server.request('POST', `/api/carts/${cartId}/coupon`, { code: 'SAVE10' });
      const res = await server.request('POST', '/api/orders', { cartId });
      assert.equal(res.status, 400);
    });
  });

  it('lists a customer’s orders with their items', async () => {
    const res = await server.request('GET', '/api/orders?customerId=1');
    assert.equal(res.status, 200);
    assert.ok(res.body.orders.length >= 2);
    assert.ok(res.body.orders.every((o: { items: unknown[] }) => o.items.length > 0));
  });

  describe('order history query count (SHOP-108)', () => {
    const customerId = 2;
    const orderCount = 12;

    before(() => {
      const { db } = server;
      db.prepare(
        "INSERT INTO customers (id, full_name, email, phone, address, created_at) VALUES (?, 'Loyal Customer', 'loyal@example.com', '+91 00000 00002', 'Flat 2, Example Residency, Testpur 000101', '2026-01-01T00:00:00.000Z')",
      ).run(customerId);
      const insertOrder = db.prepare(
        "INSERT INTO orders (id, customer_id, subtotal, discount, tax, shipping, total, payment_reference, status, created_at) VALUES (?, ?, 500, 0, 90, 0, 590, ?, 'paid', ?)",
      );
      const insertItem = db.prepare('INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)');
      for (let i = 1; i <= orderCount; i++) {
        const orderId = 1000 + i;
        insertOrder.run(orderId, customerId, `pay_hist_${i}`, `2026-02-${String(i).padStart(2, '0')}T10:00:00.000Z`);
        // Insert items out of product order, and vary the count (1 to 3) per order.
        for (const productId of [20, 10, 5].slice(0, (i % 3) + 1)) insertItem.run(orderId, productId, i, 100 + productId);
      }
    });

    it('returns the same orders and items as a per-order lookup, newest first', async () => {
      const res = await server.request('GET', `/api/orders?customerId=${customerId}`);
      assert.equal(res.status, 200);

      const orders = res.body.orders as { id: number; createdAt: string; items: unknown[] }[];
      assert.equal(orders.length, orderCount);
      assert.deepEqual(
        orders.map((o) => o.id),
        Array.from({ length: orderCount }, (_, i) => 1000 + orderCount - i),
      );

      // The pre-SHOP-108 per-order query, used here as the reference result.
      const perOrder = server.db.prepare(
        `SELECT oi.product_id AS productId, p.name, oi.quantity, oi.unit_price AS unitPrice
         FROM order_items oi JOIN products p ON p.id = oi.product_id
         WHERE oi.order_id = ?`,
      );
      for (const order of orders) {
        assert.deepEqual(order.items, JSON.parse(JSON.stringify(perOrder.all(order.id))), `items of order ${order.id}`);
      }
      assert.deepEqual(Object.keys(orders[0]), [
        'id', 'customerId', 'couponCode', 'subtotal', 'discount', 'tax', 'shipping', 'total',
        'paymentReference', 'status', 'createdAt', 'items',
      ]);
    });

    it('runs a fixed number of queries, however many orders the customer has', async () => {
      const { db } = server;
      const realPrepare = db.prepare;
      let prepared = 0;
      db.prepare = function (this: typeof db, ...args: Parameters<typeof realPrepare>) {
        prepared++;
        return realPrepare.apply(this, args);
      } as typeof realPrepare;
      try {
        const res = await server.request('GET', `/api/orders?customerId=${customerId}`);
        assert.equal(res.status, 200);
        assert.equal(res.body.orders.length, orderCount);
      } finally {
        db.prepare = realPrepare;
      }
      assert.equal(prepared, 2, 'one query for the orders, one for all their items');
    });

    it('returns an empty list for a customer with no orders', async () => {
      const res = await server.request('GET', '/api/orders?customerId=999');
      assert.equal(res.status, 200);
      assert.deepEqual(res.body, { orders: [] });
    });
  });
});
