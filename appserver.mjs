// Static server for an exported Expo web build + reverse proxy /api & /events to the Uzhavar Pay API.
// usage: node appserver.mjs <dist-dir> <port>
import http from 'http'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(process.argv[2] || '.')
const PORT = +process.argv[3] || 8082
const API = { host: '127.0.0.1', port: 8080 }

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
  '.map': 'application/json', '.txt': 'text/plain', '.wav': 'audio/wav', '.mp3': 'audio/mpeg'
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost')

  if (url.pathname.startsWith('/api') || url.pathname.startsWith('/events')) {
    const upstream = http.request(
      { ...API, path: req.url, method: req.method, headers: { ...req.headers, host: `${API.host}:${API.port}` } },
      pr => { res.writeHead(pr.statusCode || 502, pr.headers); pr.pipe(res) }
    )
    upstream.on('error', () => { try { res.writeHead(502); res.end('api proxy error') } catch {} })
    req.pipe(upstream)
    return
  }

  let file = path.join(ROOT, decodeURIComponent(url.pathname))
  if (!file.startsWith(ROOT)) { res.writeHead(403); res.end(); return }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html')
  if (!fs.existsSync(file)) file = path.join(ROOT, 'index.html') // SPA fallback
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' })
  fs.createReadStream(file).pipe(res)
}).listen(PORT, '0.0.0.0', () => console.log(`Uzhavar Pay app → http://0.0.0.0:${PORT}  (root: ${ROOT}, api → ${API.port})`))
