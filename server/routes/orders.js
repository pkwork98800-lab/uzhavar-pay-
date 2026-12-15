// Uzhavar Pay — Order routes
import express from 'express';
import { db } from '../db.js';
import { requireAuth, requireRole, requireShopper, requireCustomer, requireAdmin, getShopperByUserId } from '../middleware/auth.js';
import { apiRateLimit, securityHeaders, orderRateLimit } from '../middleware/rate-limit.js';
import { requestLogger } from '../middleware/logger.js';
import { errorHandler, requireFields, positiveNumber } from '../middleware/errors.js';
import { auditLog } from '../middleware/logger.js';

const router = express.Router();
router.use(requestLogger);
router.use(securityHeaders);
router.use(apiRateLimit);

const STORE_SLUG = 'uzhavar-pay';
const PAYMENT_METHODS = ['cod', 'upi', 'card'];
const ITEM_STATES = ['pending', 'picked', 'oos_proposed', 'substituted', 'refunded'];
const ORDER_STATUSES = ['placed', 'shopping', 'ready', 'en_route', 'delivered', 'cancelled'];

function getStoreId() {
  const s = db.prepare('SELECT id FROM stores WHERE slug = ?').get(STORE_SLUG);
  if (!s) throw Object.assign(new Error('Store not found'), { status: 500 });
  return s.id;
}

function getSettings() {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const s = {};
  for (const r of rows) s[r.key] = r.value;
  return s;
}

function computeFees(subtotal, settings, deliveryFee, peakSurcharge = 0) {
  const servicePct = Number(settings.service_fee_pct || 5) / 100;
  const taxPct = Number(settings.tax_pct || 8) / 100;
  const freeThreshold = Number(settings.free_delivery_threshold || 699);
  const delivery = subtotal >= freeThreshold ? 0 : deliveryFee;
  const service = +(subtotal * servicePct).toFixed(2);
  const tax = +(subtotal * taxPct).toFixed(2);
  const total = +(subtotal + delivery + service + tax + peakSurcharge).toFixed(2);
  return { delivery, service, tax, total };
}

// ---- GET /api/orders - list orders (role-scoped) ----
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const { status, shopperId, storeId, limit = '50', offset = '0' } = req.query;
    const userId = req.user.id;
    const role = req.user.role;

    let sql = `SELECT o.*, s.name AS store_name FROM orders o JOIN stores s ON o.store_id = s.id WHERE 1=1`;
    const params = [];

    if (role === 'customer') {
      sql += ` AND o.customer_id = ?`;
      params.push(userId);
    } else if (role === 'shopper') {
      const sp = getShopperByUserId(userId);
      if (!sp) return res.status(403).json({ error: 'No shopper profile linked to this user' });
      sql += ` AND o.shopper_id = ?`;
      params.push(sp.id);
    }
    // admin sees all

    if (status) { sql += ` AND o.status = ?`; params.push(status); }
    if (shopperId) { sql += ` AND o.shopper_id = ?`; params.push(shopperId); }
    if (storeId) { sql += ` AND o.store_id = ?`; params.push(storeId); }

    sql += ` ORDER BY o.created_at DESC LIMIT ? OFFSET ?`;
    params.push(Number(limit), Number(offset));

    const orders = db.prepare(sql).all(params);
    // Parse embedded JSON fields
    const parsed = orders.map(o => parseOrder(o));
    res.json({ orders, count: parsed.length });
  } catch (e) { next(e); }
});

// ---- GET /api/orders/:id ----
router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const o = db.prepare(`SELECT o.*, s.name AS store_name FROM orders o JOIN stores s ON o.store_id = s.id WHERE o.id = ?`).get(req.params.id);
    if (!o) return res.status(404).json({ error: 'Order not found' });

    // Authorization: customer owns it, shopper assigned, or admin
    if (req.user.role === 'customer' && o.customer_id !== req.user.id) {
      return res.status(403).json({ error: 'Not your order' });
    }
    if (req.user.role === 'shopper') {
      const sp = getShopperByUserId(req.user.id);
      if (!sp || o.shopper_id !== sp.id) return res.status(403).json({ error: 'Not assigned to you' });
    }

    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY created_at ASC').all(req.params.id);
    const chat = db.prepare('SELECT * FROM order_chat WHERE order_id = ? ORDER BY created_at ASC').all(req.params.id);
    const timeline = db.prepare('SELECT * FROM order_timeline WHERE order_id = ? ORDER BY created_at ASC').all(req.params.id);

    const order = parseOrder(o);
    order.items = items;
    order.chat = chat;
    order.timeline = timeline;
    res.json({ order });
  } catch (e) { next(e); }
});

// ---- POST /api/orders - create order ----
router.post('/', orderRateLimit, requireAuth, requireCustomer, async (req, res, next) => {
  const tx = db.transaction(() => {
    const { storeId, items, slot, payment, tip = 0, subDefault = 'best', address } = req.body;
    requireFields(req.body, ['items', 'payment']);
    if (!Array.isArray(items) || items.length === 0) {
      const e = new Error('At least one item is required'); e.status = 400; throw e;
    }
    if (!PAYMENT_METHODS.includes(payment)) {
      const e = new Error('Invalid payment method'); e.status = 400; throw e;
    }

    const storeIdResolved = getStoreId();
    if (storeId && storeId !== storeIdResolved) {
      const e = new Error('Only the Uzhavar Pay store is available'); e.status = 400; throw e;
    }

    const settings = getSettings();
    const store = db.prepare('SELECT * FROM stores WHERE id = ?').get(storeIdResolved);

    // Validate items against catalog, compute subtotal
    let subtotal = 0;
    const validatedItems = [];
    for (const it of items) {
      requireFields(it, ['productId', 'qty']);
      const p = db.prepare('SELECT * FROM products WHERE id = ? AND store_id = ?').get(it.productId, storeIdResolved);
      if (!p) {
        const e = new Error(`Product not found: ${it.productId}`); e.status = 400; throw e;
      }
      if (!p.stock) {
        const e = new Error(`${p.name} is out of stock`); e.status = 400; throw e;
      }
      const qty = Number(it.qty);
      if (!Number.isInteger(qty) || qty <= 0) {
        const e = new Error(`Invalid quantity for ${p.name}`); e.status = 400; throw e;
      }
      subtotal += p.price * qty;
      validatedItems.push({ product: p, qty });
    }

    const tipAmt = positiveNumber(tip, 'tip');
    const { delivery, service, tax, total: baseTotal } = computeFees(subtotal, settings, store.delivery_fee, slot && slot.peak ? Number(settings.peak_slot_surcharge || 20) : 0);
    const total = +(baseTotal + tipAmt).toFixed(2);

    const minBasket = Number(settings.min_basket || store.min_basket || 0);
    if (subtotal < minBasket) {
      const e = new Error(`Minimum basket of ₹${minBasket} not met`); e.status = 400; throw e;
    }

    const now = new Date().toISOString();
    const orderId = 'G' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();

    const customer = db.prepare('SELECT name, phone FROM users WHERE id = ?').get(req.user.id);
    const customerName = address?.name || customer?.name || 'Customer';
    const customerPhone = address?.phone || customer?.phone || null;

    db.prepare(`
      INSERT INTO orders (id, store_id, customer_id, status, payment_method, payment_status,
        subtotal, delivery_fee, service_fee, tax, tip, total,
        address_line, address_x, address_y, slot_date, slot_label, slot_peak, sub_default,
        customer_name, customer_phone, created_at, updated_at)
      VALUES (?, ?, ?, 'placed', ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      orderId, storeIdResolved, req.user.id, payment,
      subtotal, delivery, service, tax, tipAmt, total,
      address?.line || '', address?.x ?? 82, address?.y ?? 22,
      slot?.date || null, slot?.label || null, slot?.peak ? 1 : 0, subDefault,
      customerName, customerPhone, now, now
    );

    for (const { product, qty } of validatedItems) {
      const itemId = 'item' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      const itemKey = 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      db.prepare(`
        INSERT INTO order_items (id, key, order_id, product_id, name, unit, qty, unit_price, state, sub_pref, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)
      `).run(itemId, itemKey, orderId, product.id, product.name, product.unit, qty, product.price, subDefault, now);
    }

    db.prepare(`INSERT INTO order_timeline (order_id, label, created_at) VALUES (?, 'Order placed', ?)`).run(orderId, now);

    const order = db.prepare(`SELECT * FROM orders WHERE id = ?`).get(orderId);
    const orderItems = db.prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY created_at ASC').all(orderId);

    // payment_status for COD is 'pending' (paid on delivery), online starts 'pending' awaiting provider confirmation
    const result = {
      ...parseOrder(order),
      items: orderItems,
      payment_status: 'pending',
      message: payment === 'cod' ? 'Order placed — pay cash on delivery' : 'Order placed — await payment confirmation'
    };

    auditLog({ actor: req.user, action: 'create_order', entityType: 'order', entityId: orderId, newValues: { total, payment, items: orderItems.length }, req });
    return result;
  });

  try {
    const result = tx();
    res.status(201).json(result);
  } catch (e) { next(e); }
});

// ---- POST /api/orders/:id/action ----
router.post('/:id/action', requireAuth, async (req, res, next) => {
  const { actor, type, payload = {} } = req.body;
  if (!actor || !type) {
    const e = new Error('actor and type are required'); e.status = 400; throw e;
  }

  const tx = db.transaction(() => {
    const o = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
    if (!o) {
      const e = new Error('Order not found'); e.status = 404; throw e;
    }

    // Authorization
    if (req.user.role === 'customer' && o.customer_id !== req.user.id) {
      const e = new Error('Not your order'); e.status = 403; throw e;
    }
    if (req.user.role === 'shopper') {
      const sp = getShopperByUserId(req.user.id);
      if (!sp || o.shopper_id !== sp.id) {
        const e = new Error('Not assigned to you'); e.status = 403; throw e;
      }
    }
    // actor must match authenticated user's role
    if (actor !== req.user.role) {
      const e = new Error('Actor does not match your role'); e.status = 403; throw e;
    }

    const item = (key) => db.prepare('SELECT * FROM order_items WHERE key = ? AND order_id = ?').get(key, req.params.id);
    const now = new Date().toISOString();

    switch (type) {
      case 'accept': { // shopper accepts a placed order
        if (o.status !== 'placed') {
          const e = new Error('Order already taken'); e.status = 409; throw e;
        }
        const spId = payload.shopperId;
        const sp = db.prepare('SELECT * FROM shoppers WHERE id = ? AND status = ?').get(spId, 'approved');
        if (!sp) {
          const e = new Error('Shopper not approved'); e.status = 400; throw e;
        }
        db.prepare('UPDATE orders SET shopper_id = ?, status = \'shopping\', updated_at = ? WHERE id = ?').run(spId, now, req.params.id);
        db.prepare(`INSERT INTO order_timeline (order_id, label, created_at) VALUES (?, 'Shopper accepted — shopping started', ?)`).run(req.params.id, now);
        break;
      }
      case 'picked': { // shopper marks item picked
        if (!['shopping', 'ready'].includes(o.status)) {
          const e = new Error('Bad state for picking'); e.status = 409; throw e;
        }
        const it = item(payload.key);
        if (!it) {
          const e = new Error('Item not found'); e.status = 404; throw e;
        }
        db.prepare(`UPDATE order_items SET state = 'picked', replacement_product_id = NULL, replacement_name = NULL, replacement_unit_price = NULL WHERE key = ?`).run(payload.key);
        db.prepare(`INSERT INTO order_timeline (order_id, label, created_at) VALUES (?, 'Item picked: ' || (SELECT name FROM order_items WHERE key = ?), ?)`).run(req.params.id, payload.key, now);
        break;
      }
      case 'propose_oos': { // shopper proposes replacement
        const it = item(payload.key);
        if (!it) {
          const e = new Error('Item not found'); e.status = 404; throw e;
        }
        const rp = payload.replacementId ? db.prepare('SELECT * FROM products WHERE id = ? AND store_id = ? AND stock = 1').get(payload.replacementId, o.store_id) : null;
        if (!rp) {
          const e = new Error('Replacement product not available'); e.status = 400; throw e;
        }
        db.prepare(`UPDATE order_items SET state = 'oos_proposed', replacement_product_id = ?, replacement_name = ?, replacement_unit_price = ? WHERE key = ?`).run(rp.id, rp.name, rp.price, payload.key);
        db.prepare(`INSERT INTO order_chat (order_id, from_actor, text, created_at) VALUES (?, 'shopper', ?, ?)`).run(req.params.id, `${it.name} is out of stock — I suggest ${rp.name} (${rp.unit}). Approve?`, now);
        db.prepare(`INSERT INTO order_timeline (order_id, label, created_at) VALUES (?, 'Out of stock: ' || (SELECT name FROM order_items WHERE key = ?) || ' → proposed replacement', ?)`).run(req.params.id, payload.key, now);
        break;
      }
      case 'checkout': { // shopper finishes picking
        if (o.status !== 'shopping') {
          const e = new Error('Bad state'); e.status = 409; throw e;
        }
        const unresolved = db.prepare(`SELECT COUNT(*) AS c FROM order_items WHERE order_id = ? AND state = 'pending'`).get(req.params.id).c;
        if (unresolved > 0) {
          const e = new Error('All items must be resolved before checkout'); e.status = 409; throw e;
        }
        db.prepare('UPDATE orders SET status = \'ready\', updated_at = ? WHERE id = ?').run(now, req.params.id);
        db.prepare(`INSERT INTO order_timeline (order_id, label, created_at) VALUES (?, 'Checked out — order packed & staged', ?)`).run(req.params.id, now);
        break;
      }
      case 'start_delivery': {
        if (o.status !== 'ready') {
          const e = new Error('Bad state'); e.status = 409; throw e;
        }
        db.prepare('UPDATE orders SET status = \'en_route\', en_route_at = ?, updated_at = ? WHERE id = ?').run(now, now, req.params.id);
        db.prepare(`INSERT INTO order_timeline (order_id, label, created_at) VALUES (?, 'Out for delivery', ?)`).run(req.params.id, now);
        break;
      }
      case 'deliver': {
        if (o.status !== 'en_route') {
          const e = new Error('Bad state'); e.status = 409; throw e;
        }
        const proofType = payload.proofType || 'photo';
        const proofValue = payload.proofValue || 'doorstep.jpg';
        db.prepare(`UPDATE orders SET status = 'delivered', delivered_at = ?, updated_at = ?, proof_type = ?, proof_value = ? WHERE id = ?`).run(now, now, proofType, proofValue, req.params.id);
        db.prepare(`INSERT INTO order_timeline (order_id, label, created_at) VALUES (?, 'Delivered (' || ? || ')', ?)`).run(req.params.id, proofType === 'otp' ? 'OTP ' + proofValue : 'photo proof', now);
        // Mark payment as paid for COD on delivery
        if (o.payment_method === 'cod') {
          db.prepare(`UPDATE orders SET payment_status = 'paid' WHERE id = ?`).run(req.params.id);
        }
        break;
      }
      case 'approve_sub': { // customer approves substitution
        if (req.user.role !== 'customer') {
          const e = new Error('Customer only'); e.status = 403; throw e;
        }
        const it = item(payload.key);
        if (!it || it.state !== 'oos_proposed') {
          const e = new Error('No proposal to approve'); e.status = 409; throw e;
        }
        db.prepare(`UPDATE order_items SET state = 'substituted' WHERE key = ?`).run(payload.key);
        db.prepare(`INSERT INTO order_timeline (order_id, label, created_at) VALUES (?, 'Substitution approved: ' || (SELECT name FROM order_items WHERE key = ?) || ' → ' || (SELECT replacement_name FROM order_items WHERE key = ?), ?)`).run(req.params.id, payload.key, payload.key, now);
        recomputeTotals(req.params.id);
        break;
      }
      case 'refund_instead': { // customer refunds OOS item
        if (req.user.role !== 'customer') {
          const e = new Error('Customer only'); e.status = 403; throw e;
        }
        const it = item(payload.key);
        if (!it || it.state !== 'oos_proposed') {
          const e = new Error('No proposal to refund'); e.status = 409; throw e;
        }
        db.prepare(`UPDATE order_items SET state = 'refunded', replacement_product_id = NULL, replacement_name = NULL, replacement_unit_price = NULL WHERE key = ?`).run(payload.key);
        db.prepare(`INSERT INTO order_timeline (order_id, label, created_at) VALUES (?, 'Refund instead of replacement: ' || (SELECT name FROM order_items WHERE key = ?), ?)`).run(req.params.id, payload.key, now);
        recomputeTotals(req.params.id);
        break;
      }
      case 'cancel': {
        if (req.user.role === 'customer' && !['placed', 'shopping'].includes(o.status)) {
          const e = new Error('Too late to cancel'); e.status = 409; throw e;
        }
        if (req.user.role === 'shopper' && o.status !== 'placed') {
          const e = new Error('Cannot cancel'); e.status = 409; throw e;
        }
        db.prepare("UPDATE orders SET status = 'cancelled', cancelled_at = ?, updated_at = ? WHERE id = ?").run(now, now, req.params.id);
        db.prepare(`INSERT INTO order_timeline (order_id, label, created_at) VALUES (?, 'Order cancelled', ?)`).run(req.params.id, now);
        break;
      }
      case 'rate': {
        if (req.user.role !== 'customer') {
          const e = new Error('Customer only'); e.status = 403; throw e;
        }
        if (o.status !== 'delivered') {
          const e = new Error('Can only rate delivered orders'); e.status = 409; throw e;
        }
        const stars = Number(payload.stars);
        if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
          const e = new Error('Rating must be 1-5'); e.status = 400; throw e;
        }
        db.prepare('UPDATE orders SET rating = ?, updated_at = ? WHERE id = ?').run(stars, now, req.params.id);
        db.prepare(`INSERT INTO order_timeline (order_id, label, created_at) VALUES (?, 'Rated ' || ? || ' stars', ?)`).run(req.params.id, stars, now);
        break;
      }
      case 'set_tip': {
        if (req.user.role !== 'customer') {
          const e = new Error('Customer only'); e.status = 403; throw e;
        }
        const amt = positiveNumber(payload.amount, 'tip');
        db.prepare('UPDATE orders SET tip = ?, total = total - (SELECT tip FROM orders WHERE id = ?) + ?, updated_at = ? WHERE id = ?').run(amt, req.params.id, amt, now, req.params.id);
        db.prepare(`INSERT INTO order_timeline (order_id, label, created_at) VALUES (?, 'Tip updated to ₹' || ?, ?)`).run(req.params.id, amt, now);
        break;
      }
      case 'assign': { // admin assigns shopper
        if (req.user.role !== 'admin') {
          const e = new Error('Admin only'); e.status = 403; throw e;
        }
        if (!['placed', 'shopping'].includes(o.status)) {
          const e = new Error('Bad state for assignment'); e.status = 409; throw e;
        }
        const spId = payload.shopperId;
        const sp = db.prepare('SELECT * FROM shoppers WHERE id = ? AND status = ?').get(spId, 'approved');
        if (!sp) {
          const e = new Error('Shopper not approved'); e.status = 400; throw e;
        }
        db.prepare('UPDATE orders SET shopper_id = ?, status = CASE WHEN status = \'placed\' THEN \'shopping\' ELSE status END, updated_at = ? WHERE id = ?').run(spId, now, req.params.id);
        db.prepare(`INSERT INTO order_timeline (order_id, label, created_at) VALUES (?, 'Admin assigned shopper', ?)`).run(req.params.id, now);
        break;
      }
      case 'refund_order': { // admin refunds
        if (req.user.role !== 'admin') {
          const e = new Error('Admin only'); e.status = 403; throw e;
        }
        db.prepare("UPDATE orders SET payment_status = 'refunded', updated_at = ? WHERE id = ?").run(now, req.params.id);
        db.prepare(`INSERT INTO order_timeline (order_id, label, created_at) VALUES (?, 'Full refund issued', ?)`).run(req.params.id, now);
        break;
      }
      case 'chat': {
        const text = String(payload.text || '').slice(0, 500);
        if (!text) {
          const e = new Error('Empty message'); e.status = 400; throw e;
        }
        db.prepare(`INSERT INTO order_chat (order_id, from_actor, text, created_at) VALUES (?, ?, ?, ?)`).run(req.params.id, actor, text, now);
        break;
      }
      default: {
        const e = new Error('Unknown action'); e.status = 400; throw e;
      }
    }

    // Recompute totals for the order response
    const order = db.prepare(`SELECT * FROM orders WHERE id = ?`).get(req.params.id);
    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY created_at ASC').all(req.params.id);
    return { ...parseOrder(order), items };
  });

  try {
    const result = tx();
    res.json(result);
  } catch (e) { next(e); }
});

function recomputeTotals(orderId) {
  const o = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);
  let subtotal = 0;
  for (const it of items) {
    if (it.state === 'refunded') continue;
    const price = (it.state === 'substituted' && it.replacement_unit_price != null) ? it.replacement_unit_price : it.unit_price;
    subtotal += it.qty * price;
  }
  const settings = getSettings();
  const store = db.prepare('SELECT delivery_fee FROM stores WHERE id = ?').get(o.store_id);
  const { delivery, service, tax, total } = computeFees(subtotal, settings, store.delivery_fee, o.slot_peak ? Number(settings.peak_slot_surcharge || 20) : 0);
  const tip = o.tip || 0;
  const finalTotal = +(total + tip).toFixed(2);
  db.prepare(`UPDATE orders SET subtotal = ?, delivery_fee = ?, service_fee = ?, tax = ?, total = ?, updated_at = datetime('now') WHERE id = ?`).run(subtotal, delivery, service, tax, finalTotal, orderId);
}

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
    providerPaymentId: o.provider_payment_id,
    subtotal: o.subtotal,
    deliveryFee: o.delivery_fee,
    serviceFee: o.service_fee,
    tax: o.tax,
    tip: o.tip,
    total: o.total,
    address: { line: o.address_line, x: o.address_x, y: o.address_y },
    slot: { date: o.slot_date, label: o.slot_label, peak: Boolean(o.slot_peak) },
    subDefault: o.sub_default,
    customerName: o.customer_name,
    customerPhone: o.customer_phone,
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
