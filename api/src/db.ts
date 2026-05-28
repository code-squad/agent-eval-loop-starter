import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH =
  process.env.DB_PATH ?? path.resolve(__dirname, '..', 'data', 'app.db');

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!_db) {
    _db = new Database(DB_PATH);
    _db.pragma('journal_mode = WAL');
    _db.pragma('foreign_keys = ON');
    applySchema(_db);
  }
  return _db;
}

export function closeDb(): void {
  if (_db) {
    _db.close();
    _db = null;
  }
}

function applySchema(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id          TEXT PRIMARY KEY,
      email       TEXT NOT NULL UNIQUE,
      name        TEXT NOT NULL,
      created_at  TEXT NOT NULL,
      status      TEXT NOT NULL CHECK(status IN ('active', 'canceled'))
    );

    CREATE TABLE IF NOT EXISTS subscriptions (
      id          TEXT PRIMARY KEY,
      user_id     TEXT NOT NULL REFERENCES users(id),
      plan        TEXT NOT NULL CHECK(plan IN ('free', 'pro', 'enterprise')),
      status      TEXT NOT NULL CHECK(status IN ('trialing', 'active', 'canceled')),
      started_at  TEXT NOT NULL,
      canceled_at TEXT
    );

    CREATE TABLE IF NOT EXISTS payments (
      id           TEXT PRIMARY KEY,
      user_id      TEXT NOT NULL REFERENCES users(id),
      amount_cents INTEGER NOT NULL,
      currency     TEXT NOT NULL DEFAULT 'USD',
      status       TEXT NOT NULL CHECK(status IN ('succeeded', 'failed', 'refunded')),
      created_at   TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS usage_events (
      id          TEXT PRIMARY KEY,
      user_id     TEXT NOT NULL REFERENCES users(id),
      feature     TEXT NOT NULL CHECK(feature IN ('api_call', 'export', 'seat_invite')),
      count       INTEGER NOT NULL,
      occurred_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON subscriptions(user_id);
    CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status);
    CREATE INDEX IF NOT EXISTS idx_payments_user_id ON payments(user_id);
    CREATE INDEX IF NOT EXISTS idx_payments_created_at ON payments(created_at);
    CREATE INDEX IF NOT EXISTS idx_usage_events_user_id ON usage_events(user_id);
    CREATE INDEX IF NOT EXISTS idx_usage_events_occurred_at ON usage_events(occurred_at);
    CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at);
  `);
}
