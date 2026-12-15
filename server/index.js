// Uzhavar Pay — Production API server (Express + SQLite)
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { db, initDb, runMigrations, closeDb } from './db.js';
import { seed, seedUsers } from './seed.js';
import { logger, requestLogger } from './middleware/logger.js';
import { requestId, errorHandler, notFound } from './middleware/errors.js';
import { apiRateLimit } from './middleware/rate-limit.js';
import { sseHandler, closeAllSSE } from './events.js';
import authRoutes from './routes/auth.js';
import catalogRoutes from './routes/catalog.js';
import orderRoutes from './routes/orders.js';
import shopperRoutes from './routes/shopper.js';
import adminRoutes from './routes/admin.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 8080;

// Trust proxy (for correct IP addresses behind Render/load balancer)
app.set('trust proxy', 1);

// Security headers
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
}));

// CORS — restrict to allowed origins in production
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '*')
  .split(',')
  .map(x => x.trim())
  .filter(Boolean);
app.use(cors({
  origin: (origin, cb) => {
    if (!origin) return cb(null, true);
    if (allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
      return cb(null, true);
    }
    return cb(new Error('Origin not allowed'), false);
  },
  methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

// Body parsing
app.use(express.json({ limit: '100kb' }));

// Request ID + logging + rate limit
app.use(requestId);
app.use(requestLogger);
app.use(apiRateLimit);

// Health check
app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'uzhavar-pay-api', db: 'sqlite', time: new Date().toISOString() });
});

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/catalog', catalogRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/shoppers', shopperRoutes);
app.use('/api/admin', adminRoutes);

// SSE realtime
app.get('/events', sseHandler);

// 404
app.use(notFound);

// Error handler (must be last)
app.use(errorHandler);

// Graceful shutdown
process.on('SIGTERM', () => {
  closeAllSSE();
  closeDb();
  process.exit(0);
});

// Initialize DB, run migrations, seed, then start
async function start() {
  await initDb();
  await runMigrations();
  await seed();
  await seedUsers();
  app.listen(PORT, '0.0.0.0', () => {
    logger.info(`Uzhavar Pay API listening on 0.0.0.0:${PORT} (env: ${process.env.NODE_ENV || 'development'})`);
  });
}

start().catch(err => {
  console.error('Failed to start:', err);
  process.exit(1);
});
