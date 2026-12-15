// Uzhavar Pay — SSE event broadcast hub
import jwt from 'jsonwebtoken';
import { db } from './db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

const clients = new Map(); // res => { userId, role }

export function authenticateSSE(token) {
  if (!token) return null; // allow unauthenticated for catalog updates
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    return { userId: payload.sub, role: payload.role };
  } catch { return null; }
}

export function broadcast(scope, extra = {}) {
  const msg = `data: ${JSON.stringify({ scope, ...extra, at: Date.now() })}\n\n`;
  for (const [res, info] of clients) {
    try { res.write(msg); } catch { clients.delete(res); }
  }
}

export function sseHandler(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const token = url.searchParams.get('token');
  const auth = authenticateSSE(token);

  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
  res.flushHeaders();
  res.write(`data: ${JSON.stringify({ scope: 'hello', auth: auth ? { role: auth.role } : null })}\n\n`);
  clients.set(res, auth);
  req.on('close', () => clients.delete(res));
}

export function closeAllSSE() {
  for (const res of clients.keys()) {
    try { res.end(); } catch {}
  }
  clients.clear();
}
