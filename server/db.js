// Uzhavar Pay — SQLite database via sql.js (pure JS, no native modules)
// Works on any Node.js version and hosting platform without segfaults.
import initSqlJs from 'sql.js';
import fs from 'fs';
import path from 'path';

const __dirname = path.resolve();
const DB_PATH = process.env.DATABASE_PATH || path.join(__dirname, 'data', 'uzhavar-pay.db');

let _db = null;

// Proxy that forwards all property access to the underlying SQL.Database instance.
// This lets all route files keep using db.run(), db.get(), db.all(), etc.
export const db = new Proxy({}, {
  get(target, prop) {
    if (!_db) throw new Error('Database not initialized — call initDb() first');
    const val = _db[prop];
    if (typeof val === 'function') {
      return val.bind(_db);
    }
    return val;
  },
});

export async function initDb() {
  const SQL = await initSqlJs();

  // Load existing database file if present
  let dbData;
  try {
    dbData = fs.readFileSync(DB_PATH);
  } catch {
    dbData = null;
  }

  _db = new SQL.Database(dbData);

  // Ensure WAL mode and foreign keys
  _db.exec('PRAGMA journal_mode = WAL');
  _db.exec('PRAGMA foreign_keys = ON');

  // Add convenience methods matching better-sqlite3 API
  _db.get = function(sql, params = []) {
    const stmt = this.prepare(sql);
    stmt.bind(params);
    if (!stmt.step()) {
      stmt.free();
      return undefined;
    }
    const row = stmt.get();
    const colNames = stmt.getColumnNames();
    stmt.free();
    const obj = {};
    for (let i = 0; i < colNames.length; i++) obj[colNames[i]] = row[i];
    return obj;
  };
  _db.run = function(sql, params = []) {
    const stmt = this.prepare(sql);
    stmt.bind(params);
    const result = stmt.run();
    stmt.free();
    return result;
  };
  _db.all = function(sql, params = []) {
    const stmt = this.prepare(sql);
    stmt.bind(params);
    const colNames = stmt.getColumnNames();
    const results = [];
    while (stmt.step()) {
      const row = stmt.get();
      const obj = {};
      for (let i = 0; i < colNames.length; i++) obj[colNames[i]] = row[i];
      results.push(obj);
    }
    stmt.free();
    return results;
  };

  console.log(`[db] sqlite.js database initialized at ${DB_PATH}`);
  return _db;
}

export function getDb() {
  if (!_db) throw new Error('Database not initialized — call initDb() first');
  return _db;
}

export function saveDb() {
  if (!_db) return;
  const data = _db.export();
  try {
    fs.writeFileSync(DB_PATH, data);
  } catch (e) {
    // Degrade gracefully: if the database path isn't writable (e.g. Render's
    // /var/data mount), keep running in-memory instead of crashing the deploy.
    console.warn(`[db] Unable to persist database to "${DB_PATH}": ${e.message}. Running in-memory for this session.`);
  }
}

export async function closeDb() {
  if (_db) {
    saveDb();
    _db.close();
    _db = null;
  }
}

export async function runMigrations() {
  const database = _db;
  const migrationsDir = path.join(__dirname, 'migrations');
  const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();

  // Ensure schema_migrations table exists
  database.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    version INTEGER PRIMARY KEY,
    applied_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`);

  const applied = new Set(
    database.exec('SELECT version FROM schema_migrations')[0].values.map(r => r[0])
  );

  let count = 0;
  for (const file of files) {
    const version = Number(file.match(/^(\d+)_/)[1]);
    if (applied.has(version)) continue;

    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    database.exec(sql);
    database.run('INSERT INTO schema_migrations (version) VALUES (?)', [version]);
    saveDb();
    count++;
  }

  if (count > 0) {
    console.log(`[db] Applied ${count} migration(s) to ${DB_PATH}`);
  }
  return count;
}
