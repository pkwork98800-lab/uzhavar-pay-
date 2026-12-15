// Uzhavar Pay — SQLite database connection + migration runner
import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

const __dirname = path.resolve();
const DB_PATH = process.env.DATABASE_PATH || path.join(__dirname, 'data', 'uzhavar-pay.db');

export const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function runMigrations() {
  const migrationsDir = path.join(__dirname, 'migrations');
  const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();

  // Ensure schema_migrations table exists
  db.prepare(`CREATE TABLE IF NOT EXISTS schema_migrations (
    version INTEGER PRIMARY KEY,
    applied_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`).run();

  const applied = new Set(
    db.prepare('SELECT version FROM schema_migrations').all().map(r => r.version)
  );

  let count = 0;
  for (const file of files) {
    const version = Number(file.match(/^(\d+)_/)[1]);
    if (applied.has(version)) continue;

    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    const insert = db.prepare('INSERT INTO schema_migrations (version) VALUES (?)');
    const tx = db.transaction(() => {
      db.exec(sql);
      insert.run(version);
    });
    tx();
    count++;
  }

  if (count > 0) {
    console.log(`[db] Applied ${count} migration(s) to ${DB_PATH}`);
  }
  return count;
}

export function closeDb() {
  db.close();
}
