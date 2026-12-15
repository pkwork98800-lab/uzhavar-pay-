// Uzhavar Pay — Auth routes
import express from 'express';
import { db, saveDb } from '../db.js';
import { requireAuth, requireRole, generateToken } from '../middleware/auth.js';
import { authRateLimit, apiRateLimit, securityHeaders } from '../middleware/rate-limit.js';
import { requestLogger } from '../middleware/logger.js';
import { errorHandler, requireFields, positiveNumber } from '../middleware/errors.js';
import { auditLog } from '../middleware/logger.js';

const router = express.Router();
router.use(requestLogger);
router.use(securityHeaders);
router.use(apiRateLimit);

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

// POST /api/auth/register — customer signup
router.post('/register', authRateLimit, async (req, res, next) => {
  try {
    const { email, password, name, phone } = req.body;
    requireFields(req.body, ['email', 'password', 'name']);
    if (typeof password !== 'string' || password.length < 8) {
      const e = new Error('Password must be at least 8 characters');
      e.status = 400; throw e;
    }
    const existing = db.get('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) {
      const e = new Error('Email already registered');
      e.status = 409; throw e;
    }
    const bcrypt = await import('bcryptjs');
    const hash = await bcrypt.hash(password, 10);
    const result = db.run(
      'INSERT INTO users (email, password_hash, role, name, phone) VALUES (?, ?, ?, ?, ?)',
      [email, hash, 'customer', name, phone || null]
    );
    const user = { id: result.lastInsertRowid, email, role: 'customer', name, phone: phone || null };
    const token = generateToken(user);
    auditLog({ actor: user, action: 'register', entityType: 'user', entityId: user.id, newValues: { email, role: 'customer' }, req });
    saveDb();
    res.status(201).json({ user: { id: user.id, email, role: user.role, name, phone }, token });
  } catch (e) { next(e); }
});

// POST /api/auth/login
router.post('/login', authRateLimit, async (req, res, next) => {
  try {
    const { email, password } = req.body;
    requireFields(req.body, ['email', 'password']);
    const user = db.get('SELECT * FROM users WHERE email = ?', [email]);
    if (!user) {
      const e = new Error('Invalid credentials'); e.status = 401; throw e;
    }
    const bcrypt = await import('bcryptjs');
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) {
      const e = new Error('Invalid credentials'); e.status = 401; throw e;
    }
    if (!user.is_active) {
      const e = new Error('Account is deactivated'); e.status = 403; throw e;
    }
    const payload = { id: user.id, email: user.email, role: user.role, name: user.name, phone: user.phone };
    const token = generateToken(payload);
    auditLog({ actor: payload, action: 'login', entityType: 'user', entityId: user.id, newValues: { email }, req });
    res.json({ user: payload, token });
  } catch (e) { next(e); }
});

// GET /api/auth/me — current user
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// POST /api/auth/logout
router.post('/logout', requireAuth, (req, res) => {
  // Stateless JWT: client discards token. Record audit.
  auditLog({ actor: req.user, action: 'logout', entityType: 'user', entityId: req.user.id, newValues: {}, req });
  res.json({ ok: true });
});

// POST /api/auth/change-password
router.post('/change-password', requireAuth, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    requireFields(req.body, ['currentPassword', 'newPassword']);
    if (typeof newPassword !== 'string' || newPassword.length < 8) {
      const e = new Error('New password must be at least 8 characters'); e.status = 400; throw e;
    }
    const user = db.get('SELECT * FROM users WHERE id = ?', [req.user.id]);
    const bcrypt = await import('bcryptjs');
    const ok = await bcrypt.compare(currentPassword, user.password_hash);
    if (!ok) { const e = new Error('Current password is incorrect'); e.status = 401; throw e; }
    const hash = await bcrypt.hash(newPassword, 10);
    db.run('UPDATE users SET password_hash = ?, updated_at = datetime(\'now\') WHERE id = ?', [hash, req.user.id]);
    saveDb();
    auditLog({ actor: req.user, action: 'change_password', entityType: 'user', entityId: req.user.id, newValues: {}, req });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// Mount point note: this router is mounted at /api/auth in index.js

export default router;