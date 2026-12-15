// Uzhavar Pay — Authentication middleware
import jwt from 'jsonwebtoken';
import { db } from '../db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const JWT_EXPIRES_IN = '7d';

export function generateToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

// Middleware: require authenticated user
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+(.+)$/);
  if (!match) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    const payload = verifyToken(match[1]);
    const user = db.prepare('SELECT id, email, role, name, phone, is_active FROM users WHERE id = ?').get(payload.sub);
    if (!user || !user.is_active) {
      return res.status(401).json({ error: 'User not found or inactive' });
    }
    req.user = { id: user.id, email: user.email, role: user.role, name: user.name, phone: user.phone };
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// Middleware: require specific roles
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Authentication required' });
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden: insufficient role' });
    }
    next();
  };
}

// Middleware: require shopper role + online (for order actions)
export function requireShopper(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  if (req.user.role !== 'shopper') {
    return res.status(403).json({ error: 'Forbidden: shopper role required' });
  }
  next();
}

// Middleware: require admin role
export const requireAdmin = requireRole('admin');

// Middleware: require customer role
export const requireCustomer = requireRole('customer');

// Helper: get shopper record linked to current user
export function getShopperByUserId(userId) {
  return db.prepare('SELECT * FROM shoppers WHERE user_id = ?').get(userId);
}

export { JWT_SECRET };
