// Uzhavar Pay — Catalog routes (store + products)
import express from 'express';
import { db } from '../db.js';
import { requireAuth, requireRole, requireAdmin } from '../middleware/auth.js';
import { apiRateLimit, securityHeaders } from '../middleware/rate-limit.js';
import { requestLogger } from '../middleware/logger.js';
import { errorHandler, requireFields, positiveNumber, validUnit } from '../middleware/errors.js';
import { auditLog } from '../middleware/logger.js';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

const router = express.Router();
router.use(requestLogger);
router.use(securityHeaders);
router.use(apiRateLimit);

// GET /api/catalog/store — single Uzhavar Pay store
router.get('/store', async (req, res) => {
  const store = db.prepare('SELECT * FROM stores WHERE slug = ?').get('uzhavar-pay');
  if (!store) return res.status(404).json({ error: 'Store not found' });
  res.json({ store });
});

// GET /api/catalog/bootstrap — public read-only catalog snapshot (includes orders if authenticated)
router.get('/bootstrap', async (req, res) => {
  const store = db.prepare('SELECT * FROM stores WHERE slug = ?').get('uzhavar-pay');
  if (!store) return res.status(404).json({ error: 'Store not found' });
  const products = db.prepare('SELECT * FROM products WHERE store_id = ? ORDER BY name ASC').all(store.id);
  const shoppers = db.prepare("SELECT * FROM shoppers WHERE status = 'approved' ORDER BY name ASC").all();
  const settings = {};
  db.prepare('SELECT key, value FROM settings').all().forEach(r => { settings[r.key] = r.value; });

  const response = {
    stores: [{ ...store }],
    products,
    shoppers: shoppers.map(s => ({ id: s.id, name: s.name, phone: s.phone, vehicle: s.vehicle, status: s.status, online: s.online, rating: s.rating, deliveries: s.deliveries })),
    settings,
    orders: [],
  };

  // Optionally include orders when authenticated
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/);
  if (match) {
    try {
      const payload = jwt.verify(match[1], JWT_SECRET);
      const userId = payload.sub;
      const role = payload.role;
      let orders;
      if (role === 'customer') {
        orders = db.prepare('SELECT o.*, s.name AS store_name FROM orders o JOIN stores s ON o.store_id = s.id WHERE o.customer_id = ? ORDER BY o.created_at DESC').all(userId);
      } else if (role === 'shopper') {
        const sp = db.prepare('SELECT * FROM shoppers WHERE user_id = ?').get(userId);
        if (sp) {
          orders = db.prepare('SELECT o.*, s.name AS store_name FROM orders o JOIN stores s ON o.store_id = s.id WHERE o.shopper_id = ? ORDER BY o.created_at DESC').all(sp.id);
        } else {
          orders = [];
        }
      } else {
        // admin: all orders
        orders = db.prepare('SELECT o.*, s.name AS store_name FROM orders o JOIN stores s ON o.store_id = s.id ORDER BY o.created_at DESC').all();
      }
      response.orders = orders.map(parseOrder);
    } catch { /* token invalid, return without orders */ }
  }

  res.json(response);
});

// GET /api/catalog/products — all products for the single store
router.get('/products', async (req, res) => {
  const store = db.prepare('SELECT id FROM stores WHERE slug = ?').get('uzhavar-pay');
  if (!store) return res.status(404).json({ error: 'Store not found' });
  const products = db.prepare('SELECT * FROM products WHERE store_id = ? ORDER BY name ASC').all(store.id);
  res.json({ products, storeId: store.id });
});

// PATCH /api/catalog/products/:id — admin only: update price/stock
router.patch('/products/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { price, stock } = req.body;
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });

    const old = { price: product.price, stock: product.stock };
    const updates = [];
    const values = [];
    if (price !== undefined) {
      positiveNumber(price, 'price');
      updates.push('price = ?'); values.push(Number(price));
    }
    if (stock !== undefined) {
      const s = stock === true || stock === 1 || stock === '1' || stock === 'true' ? 1 : 0;
      updates.push('stock = ?'); values.push(s);
    }
    if (updates.length === 0) return res.json(product);
    updates.push('updated_at = datetime(\'now\')');
    values.push(req.params.id);

    db.prepare(`UPDATE products SET ${updates.join(', ')} WHERE id = ?`).run(...values);
    const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    auditLog({ actor: req.user, action: 'update_product', entityType: 'product', entityId: req.params.id, oldValues: old, newValues: { price: updated.price, stock: updated.stock }, req });
    res.json(updated);
  } catch (e) { next(e); }
});

// PATCH /api/catalog/store — admin only: update store settings
router.patch('/store', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const store = db.prepare('SELECT * FROM stores WHERE slug = ?').get('uzhavar-pay');
    if (!store) return res.status(404).json({ error: 'Store not found' });
    const { delivery_fee, min_basket, is_open, hours, tagline, address } = req.body;
    const old = { delivery_fee: store.delivery_fee, min_basket: store.min_basket, is_open: store.is_open };
    const updates = []; const values = [];
    if (delivery_fee !== undefined) { positiveNumber(delivery_fee, 'delivery_fee'); updates.push('delivery_fee = ?'); values.push(Number(delivery_fee)); }
    if (min_basket !== undefined) { positiveNumber(min_basket, 'min_basket'); updates.push('min_basket = ?'); values.push(Number(min_basket)); }
    if (is_open !== undefined) { updates.push('is_open = ?'); values.push(is_open ? 1 : 0); }
    if (hours !== undefined) { updates.push('hours = ?'); values.push(String(hours)); }
    if (tagline !== undefined) { updates.push('tagline = ?'); values.push(String(tagline)); }
    if (address !== undefined) { updates.push('address = ?'); values.push(String(address)); }
    if (updates.length === 0) return res.json(store);
    updates.push('updated_at = datetime(\'now\')');
    values.push(store.id);
    db.prepare(`UPDATE stores SET ${updates.join(', ')} WHERE id = ?`).run(...values);
    const updated = db.prepare('SELECT * FROM stores WHERE id = ?').get(store.id);
    auditLog({ actor: req.user, action: 'update_store', entityType: 'store', entityId: store.id, oldValues: old, newValues: { delivery_fee: updated.delivery_fee, min_basket: updated.min_basket, is_open: updated.is_open }, req });
    res.json(updated);
  } catch (e) { next(e); }
});

// Prevent creation of new stores via API (single-store enforcement)
router.post('/store', requireAuth, requireAdmin, (_req, res) => {
  res.status(403).json({ error: 'Creating additional stores is not allowed. Uzhavar Pay operates a single store.' });
});

function parseOrder(o) {
  if (!o) return null;
  return {
    id: o.id,
    storeId: o.store_id,
    storeName: o.store_name,
    customerId: o.customer_id,
    shopperId: o.shopper_id,
    status: o.status,
    paymentMethod: o.payment_method,
    paymentStatus: o.payment_status,
    subtotal: o.subtotal,
    deliveryFee: o.delivery_fee,
    serviceFee: o.service_fee,
    tax: o.tax,
    tip: o.tip,
    total: o.total,
    customerName: o.customer_name,
    customerPhone: o.customer_phone,
    address: { line: o.address_line, x: o.address_x, y: o.address_y },
    slot: { date: o.slot_date, label: o.slot_label, peak: Boolean(o.slot_peak) },
    subDefault: o.sub_default,
    createdAt: o.created_at,
    updatedAt: o.updated_at,
    enRouteAt: o.en_route_at,
    deliveredAt: o.delivered_at,
    cancelledAt: o.cancelled_at,
    proof: o.proof_type ? { type: o.proof_type, value: o.proof_value } : null,
    rating: o.rating,
  };
}

router.use(errorHandler);

export default router;
