// Uzhavar Pay — Migration tests
// Covers: fresh database, existing database, second migration run (idempotency),
// and the exact undefined-registry failure scenario (sql.js exec returns [] for empty SELECT).

import { describe, it, after } from 'node:test';
import assert from 'node:assert';
import fs from 'fs';
import os from 'os';
import path from 'path';

// Use a temporary database file so we never touch /var/data/uzhavar-pay.db
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'uzhavar-migration-test-'));
const tmpDbPath = path.join(tmpDir, 'test.db');
process.env.DATABASE_PATH = tmpDbPath;

import { initDb, runMigrations, closeDb, getDb } from '../db.js';

after(() => {
  try {
    closeDb();
  } catch {
    // ignore
  }
  try {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  } catch {
    // ignore
  }
});

describe('migrations — fresh database', () => {
  it('applies migration 1 on a brand-new database', async () => {
    await initDb();
    const count = await runMigrations();

    assert.equal(count, 1, 'exactly one migration should be applied on a fresh DB');

    const db = getDb();
    const versions = db.all('SELECT version FROM schema_migrations ORDER BY version');
    assert.equal(versions.length, 1);
    assert.equal(versions[0].version, 1);

    // Verify the core tables from 001_init.sql exist
    const tables = db.all(
      "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
    );
    const tableNames = tables.map(t => t.name);
    assert.ok(tableNames.includes('users'), 'users table should exist');
    assert.ok(tableNames.includes('products'), 'products table should exist');
    assert.ok(tableNames.includes('orders'), 'orders table should exist');
    assert.ok(tableNames.includes('schema_migrations'), 'schema_migrations table should exist');
  });
});

describe('migrations — existing database', () => {
  it('is a no-op when migration 1 is already applied', async () => {
    // initDb + runMigrations already ran in the previous describe block's test,
    // but each test gets a fresh _db since initDb re-creates it.
    // Re-init to simulate a restart with an existing persisted DB file.
    await initDb();
    const count = await runMigrations();

    assert.equal(count, 0, 'no migrations should be applied on second run');

    const db = getDb();
    const versions = db.all('SELECT version FROM schema_migrations ORDER BY version');
    assert.equal(versions.length, 1);
    assert.equal(versions[0].version, 1);
  });
});

describe('migrations — undefined-registry failure scenario', () => {
  it('does not crash when sql.js exec returns [] for empty SELECT', async () => {
    await initDb();

    // Simulate the exact failure: schema_migrations table exists but has zero rows,
    // so database.exec('SELECT version FROM schema_migrations') returns [].
    const db = getDb();
    db.exec('DELETE FROM schema_migrations');

    // The pre-fix code did: database.exec(...)[0].values — crashes because [0] is undefined.
    // The fixed code guards against empty results:
    const migrationRows = db.exec('SELECT version FROM schema_migrations');
    assert.equal(migrationRows.length, 0, 'sql.js returns [] for empty SELECT results');

    const applied = new Set(
      migrationRows.length > 0 ? migrationRows[0].values.map(r => r[0]) : []
    );
    assert.equal(applied.size, 0, 'no applied migrations when result set is empty');

    // Running runMigrations after clearing the table should re-apply migration 1
    // without crashing (CREATE TABLE IF NOT EXISTS is idempotent, but INSERT into
    // schema_migrations with a PRIMARY KEY would conflict — so we expect it to
    // either skip or fail safely, not crash with TypeError).
    // Since migration 1's SQL uses CREATE TABLE IF NOT EXISTS, re-running it is safe.
    // But INSERT INTO schema_migrations with version=1 would conflict if it still exists.
    // We deleted the row, so it will re-insert.
    const count = await runMigrations();
    assert.equal(count, 1, 'migration 1 should be re-applied after clearing tracking table');

    const versionsAfter = db.all('SELECT version FROM schema_migrations ORDER BY version');
    assert.equal(versionsAfter.length, 1);
    assert.equal(versionsAfter[0].version, 1);
  });
});
