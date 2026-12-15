// Uzhavar Pay — SQLite database via sql.js (pure JS, no native modules)
// Works on any Node.js version and hosting platform without segfaults.
import initSqlJs from 'sql.js';
import fs from 'fs';
import path from 'path';

const __dirname = path.resolve();

function resolveDbPath() {
  return process.env.DATABASE_PATH || path.join(__dirname, 'data', 'uzhavar-pay.db');
}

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
    dbData = fs.readFileSync(resolveDbPath());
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
    stmt.run();
    // Use this.get() (our overridden wrapper) so it returns {id: <rowid>},
    // not the raw Statement.get() array. row.id is the last insert rowid.
    const row = this.get('SELECT last_insert_rowid() AS id');
    const lastInsertRowid = row ? row.id : undefined;
    stmt.free();
    return { lastInsertRowid };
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

  console.log(`[db] sqlite.js database initialized at ${resolveDbPath()}`);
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
    fs.writeFileSync(resolveDbPath(), data);
  } catch (e) {
    // Degrade gracefully: if the database path isn't writable (e.g. Render's
    // /var/data mount), keep running in-memory instead of crashing the deploy.
    console.warn(`[db] Unable to persist database to "${resolveDbPath()}": ${e.message}. Running in-memory for this session.`);
  }
}

export async function closeDb() {
  if (_db) {
    saveDb();
    _db.close();
    _db = null;
  }
}

// Migration registry — explicit, ordered, and self-describing.
// Each entry maps a migration file to a version number. The version is also
// parsed from the filename (^(\d+)_) as a fallback for compatibility with
// existing 001_init.sql-style files.
const MIGRATION_REGISTRY = [
  { version: 1, file: '001_init.sql', description: 'Initial production schema' },
];

function resolveMigrationFiles(migrationsDir) {
  const registryFiles = new Set(MIGRATION_REGISTRY.map(m => m.file));

  // Start with registry entries that have corresponding files on disk.
  const files = MIGRATION_REGISTRY
    .filter(m => fs.existsSync(path.join(migrationsDir, m.file)))
    .map(m => ({ ...m, source: 'registry' }))
    .sort((a, b) => a.version - b.version);

  // Add any SQL files on disk that aren't in the registry, sorted after.
  const diskFiles = fs
    .readdirSync(migrationsDir)
    .filter(f => f.endsWith('.sql') && !registryFiles.has(f))
    .sort()
    .map(f => {
      const match = f.match(/^(\d+)_/);
      return {
        version: match ? Number(match[1]) : Number.MAX_SAFE_INTEGER,
        file: f,
        description: 'Unregistered migration',
        source: 'disk',
      };
    })
    .sort((a, b) => a.version - b.version);

  return [...files, ...diskFiles];
}

export async function runMigrations() {
  const database = _db;
  const migrationsDir = path.join(__dirname, 'migrations');
  const migrations = resolveMigrationFiles(migrationsDir);

  // Ensure schema_migrations table exists
  database.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    version INTEGER PRIMARY KEY,
    applied_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`);

  // sql.js exec() returns an empty array [] for a SELECT that yields zero rows,
  // not [{columns: [...], values: []}]. Guard against that so [0] is never
  // undefined when reading the applied-migration set.
  const migrationRows = database.exec('SELECT version FROM schema_migrations');
  const applied = new Set(
    migrationRows.length > 0 ? migrationRows[0].values.map(r => r[0]) : []
  );

  let count = 0;
  for (const migration of migrations) {
    const { version, file } = migration;
    if (applied.has(version)) continue;

    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');

    // Run each migration inside a transaction so a partial failure leaves the
    // database in a consistent, diagnosable state rather than half-applied.
    database.exec('BEGIN TRANSACTION');
    try {
      database.exec(sql);
      database.run(
        'INSERT INTO schema_migrations (version, applied_at) VALUES (?, datetime(\'now\'))',
        [version]
      );
      database.exec('COMMIT');
      count++;
      console.log(`[db] Applied migration ${version} (${file}): ${migration.description}`);
    } catch (e) {
      try {
        database.exec('ROLLBACK');
      } catch (_rollbackErr) {
        // Rollback failed — log but don't mask the original migration error.
        console.error(`[db] Rollback after failed migration ${version} (${file}): ${_rollbackErr.message}`);
      }
      console.error(`[db] Migration ${version} (${file}) FAILED: ${e.message}`);
      throw e;
    }
  }

  if (count > 0) {
    saveDb();
    console.log(`[db] Applied ${count} migration(s) to ${resolveDbPath()}`);
  }
  return count;
}
