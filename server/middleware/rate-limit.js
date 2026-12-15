// Uzhavar Pay — Rate limiting + security middleware
import { rateLimit } from 'express-rate-limit';

// General API rate limit
export const apiRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: process.env.NODE_ENV === 'test' ? 1000 : 120, // 120 requests per minute per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please slow down' },
});

// Strict rate limit for auth endpoints
export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // 20 attempts per 15 min per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts, please try again later' },
});

// Strict rate limit for order creation
export const orderRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30, // 30 orders per minute per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many orders placed, please slow down' },
});

// Content security + no-cache headers for sensitive responses
export function securityHeaders(req, res, next) {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('X-Frame-Options', 'DENY');
  res.set('Referrer-Policy', 'no-referrer');
  next();
}
