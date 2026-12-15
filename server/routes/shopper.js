// Uzhavar Pay — Shopper/rider routes
import express from 'express';
import { db } from '../db.js';
import { requireAuth, requireAdmin, requireShopper, getShopperByUserId } from '../middleware/auth.js';
import { apiRateLimit, securityHeaders } from '../middleware/rate-limit.js';
import { requestLogger } from '../middleware/logger.js';
import { errorHandler, requireFields } from '../middleware/errors.js';
import { auditLog } from '../middleware/logger.js';

const router = express.Router();
router.use(requestLogger);
router.use(securityHeaders);
router.use(apiRateLimit);

// GET /api/shoppers — list all shoppers (admin) or own profile (shopper/customer)
router.get('/', requireAuth, async (req, res, next) => {
  try {
    if (req.user.role === 'admin') {
      const shoppers = db.prepare('SELECT s.*, u.email FROM shoppers s LEFT JOIN users u ON s.user_id = u.id ORDER BY s.created_at DESC').all();
      res.json({ shoppers });
    } else if (req.user.role === 'shopper') {
      const sp = getShopperByUserId(req.user.id);
      if (!sp) return res.status(404).json({ error: 'Shopper profile not found' });
      res.json({ shopper: sp });
    } else {
      res.status(403).json({ error: 'Forbidden' });
    }
  } catch (e) { next(e); }
});

// POST /api/shoppers — admin creates a shopper (pending approval)
router.post('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { name, phone, vehicle } = req.body;
    requireFields(req.body, ['name', 'phone']);
    const existing = db.prepare('SELECT id FROM shoppers WHERE phone = ?').get(phone);
    if (existing) {
      const e = new Error('Phone already registered'); e.status = 409; throw e;
    }
    const result = db.prepare(`INSERT INTO shoppers (name, phone, vehicle, status, online) VALUES (?, ?, ?, 'pending', 0)`).run(name, phone, vehicle || 'Scooter');
    const sp = db.prepare('SELECT * FROM shoppers WHERE id = ?').get(result.lastInsertRowid);
    auditLog({ actor: req.user, action: 'create_shopper', entityType: 'shopper', entityId: sp.id, newValues: { name, phone, status: 'pending' }, req });
    res.status(201).json({ shopper: sp });
  } catch (e) { next(e); }
});

// PATCH /api/shoppers/:id — approve/suspend/online/offline (admin)
router.patch('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { action } = req.body;
    const sp = db.prepare('SELECT * FROM shoppers WHERE id = ?').get(req.params.id);
    if (!sp) return res.status(404).json({ error: 'Shopper not found' });

    const old = { status: sp.status, online: sp.online };
    if (action === 'approve') sp.status = 'approved';
    else if (action === 'suspend') { sp.status = 'suspended'; sp.online = 0; }
    else if (action === 'online' && sp.status === 'approved') sp.online = 1;
    else if (action === 'offline') sp.online = 0;
    else {
      const e = new Error('Invalid action'); e.status = 400; throw e;
    }

    db.prepare(`UPDATE shoppers SET status = ?, online = ?, updated_at = datetime('now') WHERE id = ?`).run(sp.status, sp.online ? 1 : 0, req.params.id);
    const updated = db.prepare('SELECT * FROM shoppers WHERE id = ?').get(req.params.id);
    auditLog({ actor: req.user, action: `shopper_${action}`, entityType: 'shopper', entityId: sp.id, oldValues: old, newValues: { status: updated.status, online: updated.online }, req });
    res.json({ shopper: updated });
  } catch (e) { next(e); }
});

// PATCH /api/shoppers/me/online — shopper toggles own online status
router.patch('/me/online', requireAuth, requireShopper, async (req, res, next) => {
  try {
    const { online } = req.body;
    const sp = getShopperByUserId(req.user.id);
    if (!sp) return res.status(404).json({ error: 'Shopper profile not found' });
    if (sp.status !== 'approved') {
      return res.status(403).json({ error: 'Shopper not approved' });
    }
    const val = online === true || online === 1 || online === '1' || online === 'true' ? 1 : 0;
    db.prepare(`UPDATE shoppers SET online = ?, updated_at = datetime('now') WHERE id = ?`).run(val, sp.id);
    const updated = db.prepare('SELECT * FROM shoppers WHERE id = ?').get(sp.id);
    auditLog({ actor: req.user, action: `shopper_${val ? 'online' : 'offline'}`, entityType: 'shopper', entityId: sp.id, newValues: { online: Boolean(val) }, req });
    res.json({ shopper: updated });
  } catch (e) { next(e); }
});

router.use(errorHandler);

export default router;
