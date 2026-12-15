// Uzhavar Pay — Error handler + request ID + validation helpers
import { v4 as uuidv4 } from 'uuid';

export function requestId(req, res, next) {
  req.id = req.get('X-Request-Id') || uuidv4();
  res.set('X-Request-Id', req.id);
  next();
}

export function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  const message = status < 500 ? err.message : 'Internal server error';
  console.error(`[${req.id}] ${err.stack || err.message}`);
  res.status(status).json({
    error: message,
    requestId: req.id,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
}

export function notFound(req, res) {
  res.status(404).json({ error: 'Not found', requestId: req.id });
}

// Validate required fields in body
export function requireFields(body, fields) {
  const missing = fields.filter(f => body[f] === undefined || body[f] === null || body[f] === '');
  if (missing.length) {
    const e = new Error(`Missing required fields: ${missing.join(', ')}`);
    e.status = 400;
    throw e;
  }
}

// Validate positive number
export function positiveNumber(value, field) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) {
    const e = new Error(`Invalid ${field}: must be a non-negative number`);
    e.status = 400;
    throw e;
  }
  return n;
}

// Validate unit is kg or each
export function validUnit(unit) {
  if (unit !== 'kg' && unit !== 'each') {
    const e = new Error(`Invalid unit: must be 'kg' or 'each'`);
    e.status = 400;
    throw e;
  }
  return unit;
}
