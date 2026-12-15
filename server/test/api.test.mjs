// Uzhavar Pay — Backend tests
import { describe, it, after, before } from 'node:test';
import assert from 'node:assert';
import { db, initDb } from '../db.js';
import { seed, seedUsers } from '../seed.js';

const API_BASE = 'http://127.0.0.1:8080';
let customerToken, shopperToken, adminToken, orderId;
async function request(path, opts = {}) {
  const res = await fetch(API_BASE + path, {
    method: opts.method || 'GET',
    headers: { 'Content-Type': 'application/json', ...(opts.token ? { Authorization: 'Bearer ' + opts.token } : {}), ...opts.headers },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

before(async () => {
  // Ensure DB is initialized before using it directly
  await initDb();
  // Reset DB
  db.prepare('PRAGMA foreign_keys = OFF').run();
  db.prepare('DELETE FROM order_items').run();
  db.prepare('DELETE FROM order_chat').run();
  db.prepare('DELETE FROM order_timeline').run();
  db.prepare('DELETE FROM orders').run();
  db.prepare('DELETE FROM shoppers').run();
  db.prepare('DELETE FROM products').run();
  db.prepare('DELETE FROM users').run();
  db.prepare('DELETE FROM settings').run();
  db.prepare('DELETE FROM stores').run();
  db.prepare('PRAGMA foreign_keys = ON').run();
  await seed();
  await seedUsers();
});

after(() => {
  db.close();
});

describe('Authentication', () => {
  it('registers a customer', async () => {
    const { status, body } = await request('/api/auth/register', {
      method: 'POST',
      body: { email: 't@test.in', password: 'Test1234!', name: 'Test User', phone: '+91 12345 67890' }
    });
    assert.equal(status, 201, JSON.stringify(body));
    assert.ok(body.token);
    assert.equal(body.user.email, 't@test.in');
    assert.equal(body.user.role, 'customer');
  });

  it('rejects duplicate registration', async () => {
    const { status } = await request('/api/auth/register', {
      method: 'POST',
      body: { email: 't@test.in', password: 'Test1234!', name: 'Test User' }
    });
    assert.equal(status, 409);
  });

  it('logs in as customer', async () => {
    const { status, body } = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 't@test.in', password: 'Test1234!' }
    });
    assert.equal(status, 200);
    customerToken = body.token;
    assert.ok(customerToken);
  });

  it('logs in as shopper', async () => {
    const { status, body } = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'amit.kumar@uzhavarpay.in', password: 'Shopper123!' }
    });
    assert.equal(status, 200);
    shopperToken = body.token;
    assert.ok(shopperToken);
    assert.equal(body.user.role, 'shopper');
  });

  it('logs in as admin', async () => {
    const { status, body } = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@uzhavarpay.in', password: 'Admin@12345' }
    });
    assert.equal(status, 200);
    adminToken = body.token;
    assert.ok(adminToken);
  });

  it('gets current user', async () => {
    const { status, body } = await request('/api/auth/me', { token: customerToken });
    assert.equal(status, 200);
    assert.equal(body.user.role, 'customer');
  });
});

describe('Catalog', () => {
  it('returns exactly one store named Uzhavar Pay', async () => {
    const { status, body } = await request('/api/catalog/store');
    assert.equal(status, 200);
    assert.equal(body.store.name, 'Uzhavar Pay');
  });

  it('returns exactly 18 products', async () => {
    const { status, body } = await request('/api/catalog/products');
    assert.equal(status, 200);
    assert.equal(body.products.length, 18);
    const names = body.products.map(p => p.name);
    assert.ok(names.includes('Tomato'));
    assert.ok(names.includes('Lemon'));
    const lemon = body.products.find(p => p.name === 'Lemon');
    assert.equal(lemon.price, 10);
    assert.equal(lemon.unit, 'each');
    const tomato = body.products.find(p => p.name === 'Tomato');
    assert.equal(tomato.price, 35);
    assert.equal(tomato.unit, 'kg');
  });

  it('prevents creating additional stores', async () => {
    const { status } = await request('/api/catalog/store', {
      method: 'POST',
      token: adminToken,
      body: { name: 'Fake Store' }
    });
    assert.equal(status, 403);
  });
});

describe('Orders', () => {
  it('creates an order', async () => {
    const { body: cat } = await request('/api/catalog/store');
    const storeId = cat.store.id;
    const { body: prod } = await request('/api/catalog/products');
    const tomato = prod.products.find(p => p.name === 'Tomato');
    const potato = prod.products.find(p => p.name === 'Potato');
    const { status, body } = await request('/api/orders', {
      method: 'POST',
      token: customerToken,
      body: {
        storeId,
        items: [{ productId: tomato.id, qty: 2 }, { productId: potato.id, qty: 1 }],
        payment: 'cod',
        tip: 20,
        slot: { date: 'Today', label: '10:00 - 11:00 AM', peak: false },
        address: { line: '221B Flat 402, HSR Layout', x: 82, y: 22 }
      }
    });
    assert.equal(status, 201, JSON.stringify(body));
    assert.ok(body.id);
    orderId = body.id;
    assert.ok(body.total > 0);
    assert.equal(body.paymentStatus, 'pending');
  });

  it('rejects missing items', async () => {
    const { status } = await request('/api/orders', {
      method: 'POST',
      token: customerToken,
      body: { storeId: 1, items: [], payment: 'cod' }
    });
    assert.equal(status, 400);
  });

  it('lists orders for customer', async () => {
    const { status, body } = await request('/api/orders', { token: customerToken });
    assert.equal(status, 200);
    assert.ok(body.orders.length >= 1);
  });

  it('gets a specific order', async () => {
    const { status, body } = await request('/api/orders/' + orderId, { token: customerToken });
    assert.equal(status, 200);
    assert.equal(body.order.id, orderId);
    assert.equal(body.order.items.length, 2);
  });

  it('denies customer access to another order', async () => {
    // Register a second customer
    await request('/api/auth/register', {
      method: 'POST',
      body: { email: 'c2@test.in', password: 'Test1234!', name: 'User Two' }
    });
    const { status, body: b2 } = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'c2@test.in', password: 'Test1234!' }
    });
    const { status: s2 } = await request('/api/orders/' + orderId, { token: b2.token });
    assert.equal(s2, 403);
  });

  it('admin assigns shopper to order', async () => {
    const { body: shoppers } = await request('/api/shoppers', { token: adminToken });
    const sp = shoppers.shoppers[0];
    const { status, body } = await request('/api/orders/' + orderId + '/action', {
      method: 'POST',
      token: adminToken,
      body: { actor: 'admin', type: 'assign', payload: { shopperId: sp.id } }
    });
    assert.equal(status, 200, JSON.stringify(body));
    assert.equal(body.status, 'shopping');
    assert.equal(body.shopperId, sp.id);
  });

  it('shopper rejects assign action (wrong role)', async () => {
    const { body: shoppers } = await request('/api/shoppers', { token: adminToken });
    const sp = shoppers.shoppers[0];
    const { status } = await request('/api/orders/' + orderId + '/action', {
      method: 'POST',
      token: shopperToken,
      body: { actor: 'shopper', type: 'assign', payload: { shopperId: sp.id } }
    });
    assert.equal(status, 403);
  });

  it('shopper picks items', async () => {
    const { body } = await request('/api/orders/' + orderId, { token: customerToken });
    const keys = body.order.items.map(i => i.key);
    for (const key of keys) {
      const { status } = await request('/api/orders/' + orderId + '/action', {
        method: 'POST',
        token: shopperToken,
        body: { actor: 'shopper', type: 'picked', payload: { key } }
      });
      assert.equal(status, 200);
    }
  });

  it('shopper checks out (all items resolved)', async () => {
    const { status } = await request('/api/orders/' + orderId + '/action', {
      method: 'POST',
      token: shopperToken,
      body: { actor: 'shopper', type: 'checkout', payload: {} }
    });
    assert.equal(status, 200);
  });

  it('shopper starts delivery', async () => {
    const { status, body } = await request('/api/orders/' + orderId + '/action', {
      method: 'POST',
      token: shopperToken,
      body: { actor: 'shopper', type: 'start_delivery', payload: {} }
    });
    assert.equal(status, 200);
    assert.equal(body.status, 'en_route');
  });

  it('shopper delivers with photo proof', async () => {
    const { status, body } = await request('/api/orders/' + orderId + '/action', {
      method: 'POST',
      token: shopperToken,
      body: { actor: 'shopper', type: 'deliver', payload: { proofType: 'photo', proofValue: 'doorstep.jpg' } }
    });
    assert.equal(status, 200);
    assert.equal(body.status, 'delivered');
    assert.equal(body.paymentStatus, 'paid'); // COD auto-paid
    assert.ok(body.proof);
  });

  it('customer rates delivered order', async () => {
    const { status } = await request('/api/orders/' + orderId + '/action', {
      method: 'POST',
      token: customerToken,
      body: { actor: 'customer', type: 'rate', payload: { stars: 5 } }
    });
    assert.equal(status, 200);
  });

  it('admin sees audit logs', async () => {
    const { status, body } = await request('/api/admin/audit', { token: adminToken });
    assert.equal(status, 200);
    assert.ok(Array.isArray(body.logs));
    assert.ok(body.logs.length > 0);
  });

  it('admin gets stats', async () => {
    const { status, body } = await request('/api/admin/stats', { token: adminToken });
    assert.equal(status, 200);
    assert.equal(body.totalStores, 1);
    assert.equal(body.totalProducts, 18);
    assert.equal(body.liveProducts, 18);
  });
});

describe('Authorization boundaries', () => {
  it('shopper cannot access unassigned order', async () => {
    // Create a new order assigned to no one
    const { body: cat } = await request('/api/catalog/store');
    const { body: prod } = await request('/api/catalog/products');
    const tomato = prod.products.find(p => p.name === 'Tomato');
    const { body: b } = await request('/api/orders', {
      method: 'POST',
      token: customerToken,
      body: { storeId: cat.store.id, items: [{ productId: tomato.id, qty: 1 }], payment: 'cod' }
    });
    const otherId = b.id;
    const { status } = await request('/api/orders/' + otherId, { token: shopperToken });
    assert.equal(status, 403);
  });

  it('customer cannot perform shopper actions on placed order', async () => {
    // Create a fresh placed order
    const { body: cat } = await request('/api/catalog/store');
    const { body: prod } = await request('/api/catalog/products');
    const tomato = prod.products.find(p => p.name === 'Tomato');
    const { body: b } = await request('/api/orders', {
      method: 'POST',
      token: customerToken,
      body: { storeId: cat.store.id, items: [{ productId: tomato.id, qty: 1 }], payment: 'cod' }
    });
    // Customer tries to act as shopper → role mismatch → 403
    const { status } = await request('/api/orders/' + b.id + '/action', {
      method: 'POST',
      token: customerToken,
      body: { actor: 'shopper', type: 'picked', payload: { key: 'k0' } }
    });
    assert.equal(status, 403);
  });
});
