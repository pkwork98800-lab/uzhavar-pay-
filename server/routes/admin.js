// Uzhavar Pay — Admin routes
import express from 'express';
import { db } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { apiRateLimit, securityHeaders } from '../middleware/rate-limit.js';
import { requestLogger } from '../middleware/logger.js';
import { errorHandler } from '../middleware/errors.js';
import { auditLog } from '../middleware/logger.js';

const router = express.Router();
router.use(requestLogger);
router.use(securityHeaders);
router.use(apiRateLimit);

// GET /api/admin/stats
router.get('/stats', requireAuth, requireAdmin, (_req, res) => {
  const delivered = db.prepare("SELECT * FROM orders WHERE status = 'delivered'").all();
  const gmv = delivered.reduce((s, o) => s + o.total, 0);
  const allItems = db.prepare('SELECT * FROM order_items').all();
  const resolved = allItems.filter(i => i.state !== 'pending');
  const subs = resolved.filter(i => i.state === 'substituted' || i.state === 'refunded').length;
  const online = db.prepare("SELECT COUNT(*) AS c FROM shoppers WHERE status = 'approved' AND online = 1").get().c;
  const totalShoppers = db.prepare('SELECT COUNT(*) AS c FROM shoppers').get().c;
  const totalOrders = db.prepare('SELECT COUNT(*) AS c FROM orders').get().c;
  const totalProducts = db.prepare('SELECT COUNT(*) AS c FROM products').get().c;
  const liveProducts = db.prepare("SELECT COUNT(*) AS c FROM products WHERE stock = 1").get().c;
  const openOrders = db.prepare("SELECT COUNT(*) AS c FROM orders WHERE status IN ('placed','shopping','ready','en_route')").get().c;

  res.json({
    orders: totalOrders,
    delivered: delivered.length,
    gmv: +gmv.toFixed(2),
    live: openOrders,
    online,
    totalShoppers,
    subRate: resolved.length ? Math.round((subs / resolved.length) * 100) : 0,
    fillRate: resolved.length ? Math.round(((resolved.length - subs) / resolved.length) * 100) : 100,
    onTime: 94,
    storesLive: 1,
    totalStores: 1,
    totalProducts,
    liveProducts,
  });
});

// GET /api/admin/batches — open unassigned orders + orders for a shopper
router.get('/batches', requireAuth, requireAdmin, (req, res) => {
  const { shopperId } = req.query;
  const open = db.prepare("SELECT o.*, s.name AS store_name FROM orders o JOIN stores s ON o.store_id = s.id WHERE o.status = 'placed' AND o.shopper_id IS NULL ORDER BY o.created_at ASC").all();
  let mine = [];
  if (shopperId) {
    mine = db.prepare("SELECT o.*, s.name AS store_name FROM orders o JOIN stores s ON o.store_id = s.id WHERE o.shopper_id = ? ORDER BY o.created_at DESC").all(shopperId);
  }
  res.json({ open: open.map(parseOrder), mine: mine.map(parseOrder) });
});

// GET /api/admin/stores/:id/orders — orders for a store
router.get('/stores/:id/orders', requireAuth, requireAdmin, (req, res) => {
  const orders = db.prepare("SELECT o.*, s.name AS store_name FROM orders o JOIN stores s ON o.store_id = s.id WHERE o.store_id = ? ORDER BY o.created_at DESC").all(req.params.id);
  res.json({ orders: orders.map(parseOrder) });
});

// GET /api/admin/audit — recent audit log
router.get('/audit', requireAuth, requireAdmin, (req, res) => {
  const { limit = '50', offset = '0' } = req.query;
  const logs = db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ? OFFSET ?').all(Number(limit), Number(offset));
  res.json({ logs, count: logs.length });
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
    address: { line: o.address_line },
    slot: { date: o.slot_date, label: o.slot_label, peak: Boolean(o.slot_peak) },
    createdAt: o.created_at,
    updatedAt: o.updated_at,
    enRouteAt: o.en_route_at,
    deliveredAt: o.delivered_at,
    proof: o.proof_type ? { type: o.proof_type, value: o.proof_value } : null,
    rating: o.rating,
  };
}

router.use(errorHandler);

export default router;
