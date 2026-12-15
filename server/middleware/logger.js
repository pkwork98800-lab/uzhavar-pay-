// Uzhavar Pay — logger + audit helper
import winston from 'winston';
import { db } from '../db.js';

const logDir = process.env.LOG_DIR || (process.cwd() + '/logs');

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: logDir + '/error.log', level: 'error' }),
    new winston.transports.File({ filename: logDir + '/combined.log' }),
  ],
});

export function requestLogger(req, res, next) {
  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    logger.http(req.method + ' ' + req.originalUrl + ' ' + res.statusCode + ' - ' + ms + 'ms');
  });
  next();
}

export function auditLog({ actor, action, entityType, entityId, oldValues, newValues, req }) {
  try {
    const ip = req && req.ip ? req.ip : '-';
    const sql = 'INSERT INTO audit_logs (actor_id, actor_role, actor_name, action, entity_type, entity_id, old_values, new_values, ip_address, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)';
    db.prepare(sql).run(
      actor && actor.id ? actor.id : null,
      actor && actor.role ? actor.role : null,
      actor && actor.name ? actor.name : null,
      action,
      entityType,
      String(entityId),
      oldValues ? JSON.stringify(oldValues) : null,
      newValues ? JSON.stringify(newValues) : null,
      ip,
      req && req.headers && req.headers['user-agent'] ? req.headers['user-agent'] : '-'
    );
  } catch (e) {
    logger.error('audit log failed: ' + e.message);
  }
}
