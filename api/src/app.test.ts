import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TEST_DB = path.resolve(__dirname, '..', 'data', 'test.db');

process.env.ADMIN_TOKEN = 'test-token';
process.env.DB_PATH = TEST_DB;

// Dynamic import so env vars are set first
const { default: app } = await import('./app.js');
const { getDb, closeDb } = await import('./db.js');

function setupTestDb() {
  if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
  const db = new Database(TEST_DB);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL, created_at TEXT NOT NULL, status TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS subscriptions (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, plan TEXT NOT NULL, status TEXT NOT NULL, started_at TEXT NOT NULL, canceled_at TEXT);
    CREATE TABLE IF NOT EXISTS payments (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, amount_cents INTEGER NOT NULL, currency TEXT NOT NULL DEFAULT 'USD', status TEXT NOT NULL, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS usage_events (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, feature TEXT NOT NULL, count INTEGER NOT NULL, occurred_at TEXT NOT NULL);
  `);
  db.prepare(`INSERT INTO users VALUES ('u1', 'alice@test.com', '김지민', '2024-01-01 00:00:00', 'active')`).run();
  db.prepare(`INSERT INTO subscriptions VALUES ('s1', 'u1', 'pro', 'active', '2024-01-01 00:00:00', NULL)`).run();
  db.prepare(`INSERT INTO payments VALUES ('p1', 'u1', 4900, 'USD', 'succeeded', '2024-01-15 00:00:00')`).run();
  db.prepare(`INSERT INTO usage_events VALUES ('e1', 'u1', 'api_call', 50, datetime('now', '-1 day'))`).run();
  db.close();
}

beforeAll(() => {
  setupTestDb();
});

afterAll(() => {
  closeDb();
  if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
});

describe('인증', () => {
  it('토큰 없이 /api/metrics 요청하면 401 반환', async () => {
    const res = await request(app).get('/api/metrics');
    expect(res.status).toBe(401);
  });

  it('잘못된 토큰으로 요청하면 401 반환', async () => {
    const res = await request(app)
      .get('/api/metrics')
      .set('Authorization', 'Bearer wrong-token');
    expect(res.status).toBe(401);
  });
});

describe('GET /api/metrics', () => {
  it('올바른 토큰으로 4개 집계 필드 반환', async () => {
    const res = await request(app)
      .get('/api/metrics')
      .set('Authorization', 'Bearer test-token');
    expect(res.status).toBe(200);
    expect(typeof res.body.totalUsers).toBe('number');
    expect(typeof res.body.mrrCents).toBe('number');
    expect(typeof res.body.paymentSuccessRate).toBe('number');
    expect(typeof res.body.activeUsers7d).toBe('number');
    expect(Array.isArray(res.body.recentSignups)).toBe(true);
    expect(Array.isArray(res.body.recentPayments)).toBe(true);
  });
});

describe('GET /api/users', () => {
  it('사용자 리스트 반환', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', 'Bearer test-token');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.users)).toBe(true);
    expect(res.body.users.length).toBeGreaterThan(0);
  });
});

describe('GET /api/users/:id', () => {
  it('존재하는 사용자 상세 반환', async () => {
    const res = await request(app)
      .get('/api/users/u1')
      .set('Authorization', 'Bearer test-token');
    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe('u1');
    expect(Array.isArray(res.body.subscriptions)).toBe(true);
    expect(Array.isArray(res.body.payments)).toBe(true);
    expect(Array.isArray(res.body.recentUsage)).toBe(true);
  });

  it('존재하지 않는 사용자는 404 반환', async () => {
    const res = await request(app)
      .get('/api/users/nonexistent')
      .set('Authorization', 'Bearer test-token');
    expect(res.status).toBe(404);
  });
});
