import 'dotenv/config';
import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'app.db');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Schema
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

// -- Deterministic PRNG (mulberry32) --
function makePrng(seed: number) {
  let s = seed;
  return function rand(): number {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = makePrng(42);

function randInt(min: number, max: number): number {
  return Math.floor(rand() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(rand() * arr.length)];
}

// -- Data generation helpers --
const FIRST_NAMES = [
  '지민', '준혁', '수아', '민준', '서연', '하준', '지우', '민서', '예준', '소연',
  '도현', '채원', '시우', '지유', '주원', '나윤', '현우', '수빈', '태양', '가은',
  '은혁', '다은', '우진', '하은', '재원', '유나', '상현', '수현', '건우', '예은',
  '진우', '지현', '민혁', '혜린', '승우', '지연', '태현', '보람', '성민', '세아',
];
const LAST_NAMES = [
  '김', '이', '박', '최', '정', '강', '조', '윤', '장', '임',
  '한', '오', '서', '신', '권', '황', '안', '송', '류', '전',
];
const EMAIL_DOMAINS = [
  'gmail.com', 'naver.com', 'kakao.com', 'daum.net', 'outlook.com', 'yahoo.com',
];
const PLANS: Array<'free' | 'pro' | 'enterprise'> = ['free', 'pro', 'enterprise'];
const PLAN_CENTS: Record<string, number> = { free: 0, pro: 4900, enterprise: 19900 };
const FEATURES: Array<'api_call' | 'export' | 'seat_invite'> = ['api_call', 'export', 'seat_invite'];

function makeName(): string {
  return pick(LAST_NAMES) + pick(FIRST_NAMES);
}

let globalCounter = 0;
function uid(prefix: string): string {
  return `${prefix}_${String(++globalCounter).padStart(8, '0')}`;
}

function addDays(isoDate: string, days: number): string {
  const d = new Date(isoDate);
  d.setDate(d.getDate() + days);
  return d.toISOString().replace('T', ' ').slice(0, 19);
}

function isoNow(): string {
  return new Date().toISOString().replace('T', ' ').slice(0, 19);
}

function randomDate(startDaysAgo: number, endDaysAgo: number): string {
  const now = Date.now();
  const start = now - startDaysAgo * 86400000;
  const end = now - endDaysAgo * 86400000;
  const ms = start + rand() * (end - start);
  return new Date(ms).toISOString().replace('T', ' ').slice(0, 19);
}

// -- Existing rows check --
const existingUsers = (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c;
if (existingUsers > 0) {
  console.log(`DB already has ${existingUsers} users — skipping seed. Run reset first.`);
  db.close();
  process.exit(0);
}

// -- Seed --
const USER_COUNT = 3000;
const NOW = isoNow();

const insertUser = db.prepare(
  `INSERT INTO users (id, email, name, created_at, status) VALUES (?, ?, ?, ?, ?)`
);
const insertSub = db.prepare(
  `INSERT INTO subscriptions (id, user_id, plan, status, started_at, canceled_at) VALUES (?, ?, ?, ?, ?, ?)`
);
const insertPayment = db.prepare(
  `INSERT INTO payments (id, user_id, amount_cents, currency, status, created_at) VALUES (?, ?, ?, ?, ?, ?)`
);
const insertUsage = db.prepare(
  `INSERT INTO usage_events (id, user_id, feature, count, occurred_at) VALUES (?, ?, ?, ?, ?)`
);

type SubState =
  | 'free_active'
  | 'free_canceled'
  | 'trialing'
  | 'pro_active'
  | 'pro_canceled_then_resubscribed'
  | 'enterprise_active'
  | 'pro_canceled';

// Weight distribution for user states
const STATE_WEIGHTS: [SubState, number][] = [
  ['free_active', 25],
  ['pro_active', 30],
  ['enterprise_active', 8],
  ['trialing', 10],
  ['pro_canceled', 12],
  ['free_canceled', 7],
  ['pro_canceled_then_resubscribed', 8],
];

function pickWeighted(): SubState {
  const total = STATE_WEIGHTS.reduce((s, [, w]) => s + w, 0);
  let r = rand() * total;
  for (const [state, weight] of STATE_WEIGHTS) {
    r -= weight;
    if (r <= 0) return state;
  }
  return STATE_WEIGHTS[0][0];
}

const usedEmails = new Set<string>();

const seedAll = db.transaction(() => {
  for (let i = 0; i < USER_COUNT; i++) {
    const userId = uid('usr');
    const name = makeName();
    let email: string;
    do {
      email = `${name.toLowerCase().replace(/\s/g, '')}${randInt(1, 9999)}@${pick(EMAIL_DOMAINS)}`;
    } while (usedEmails.has(email));
    usedEmails.add(email);

    const signupDate = randomDate(730, 1); // within last 2 years
    const state = pickWeighted();
    let userStatus: 'active' | 'canceled' = 'active';

    if (state === 'free_active') {
      insertUser.run(userId, email, name, signupDate, 'active');
      insertSub.run(uid('sub'), userId, 'free', 'active', signupDate, null);

    } else if (state === 'free_canceled') {
      userStatus = 'canceled';
      insertUser.run(userId, email, name, signupDate, 'canceled');
      const cancelDate = addDays(signupDate, randInt(5, 120));
      insertSub.run(uid('sub'), userId, 'free', 'canceled', signupDate, cancelDate);

    } else if (state === 'trialing') {
      insertUser.run(userId, email, name, signupDate, 'active');
      const plan = pick(['pro', 'enterprise'] as const);
      insertSub.run(uid('sub'), userId, plan, 'trialing', signupDate, null);

    } else if (state === 'pro_active') {
      insertUser.run(userId, email, name, signupDate, 'active');
      const plan = pick(['pro', 'enterprise'] as const);
      const subId = uid('sub');
      insertSub.run(subId, userId, plan, 'active', signupDate, null);
      // Monthly payments
      const monthsActive = randInt(1, 24);
      for (let m = 0; m < monthsActive; m++) {
        const payDate = addDays(signupDate, m * 30 + randInt(0, 2));
        if (payDate > NOW) break;
        const failRoll = rand();
        let payStatus: 'succeeded' | 'failed' | 'refunded' = 'succeeded';
        if (failRoll < 0.04) payStatus = 'failed';
        else if (failRoll < 0.06) payStatus = 'refunded';
        insertPayment.run(
          uid('pay'), userId, PLAN_CENTS[plan], 'USD', payStatus, payDate
        );
      }

    } else if (state === 'enterprise_active') {
      insertUser.run(userId, email, name, signupDate, 'active');
      const subId = uid('sub');
      insertSub.run(subId, userId, 'enterprise', 'active', signupDate, null);
      const monthsActive = randInt(1, 24);
      for (let m = 0; m < monthsActive; m++) {
        const payDate = addDays(signupDate, m * 30 + randInt(0, 2));
        if (payDate > NOW) break;
        const failRoll = rand();
        let payStatus: 'succeeded' | 'failed' | 'refunded' = 'succeeded';
        if (failRoll < 0.03) payStatus = 'failed';
        else if (failRoll < 0.04) payStatus = 'refunded';
        insertPayment.run(uid('pay'), userId, PLAN_CENTS['enterprise'], 'USD', payStatus, payDate);
      }

    } else if (state === 'pro_canceled') {
      userStatus = 'canceled';
      insertUser.run(userId, email, name, signupDate, 'canceled');
      const plan = pick(['pro', 'enterprise'] as const);
      const monthsActive = randInt(1, 12);
      const cancelDate = addDays(signupDate, monthsActive * 30 + randInt(0, 10));
      insertSub.run(uid('sub'), userId, plan, 'canceled', signupDate, cancelDate);
      for (let m = 0; m < monthsActive; m++) {
        const payDate = addDays(signupDate, m * 30 + randInt(0, 2));
        if (payDate > cancelDate || payDate > NOW) break;
        const failRoll = rand();
        let payStatus: 'succeeded' | 'failed' | 'refunded' = 'succeeded';
        if (failRoll < 0.05) payStatus = 'failed';
        else if (failRoll < 0.08) payStatus = 'refunded';
        insertPayment.run(uid('pay'), userId, PLAN_CENTS[plan], 'USD', payStatus, payDate);
      }

    } else if (state === 'pro_canceled_then_resubscribed') {
      // First sub: canceled, then re-subscribed
      insertUser.run(userId, email, name, signupDate, 'active');
      const plan1 = 'pro' as const;
      const months1 = randInt(2, 8);
      const cancelDate1 = addDays(signupDate, months1 * 30);
      insertSub.run(uid('sub'), userId, plan1, 'canceled', signupDate, cancelDate1);
      for (let m = 0; m < months1; m++) {
        const payDate = addDays(signupDate, m * 30 + randInt(0, 2));
        if (payDate > cancelDate1 || payDate > NOW) break;
        insertPayment.run(uid('pay'), userId, PLAN_CENTS[plan1], 'USD', 'succeeded', payDate);
      }
      // Gap then re-subscribe
      const restartDate = addDays(cancelDate1, randInt(14, 90));
      if (restartDate < NOW) {
        const plan2 = pick(['pro', 'enterprise'] as const);
        insertSub.run(uid('sub'), userId, plan2, 'active', restartDate, null);
        const months2 = randInt(1, 6);
        for (let m = 0; m < months2; m++) {
          const payDate = addDays(restartDate, m * 30 + randInt(0, 2));
          if (payDate > NOW) break;
          insertPayment.run(uid('pay'), userId, PLAN_CENTS[plan2], 'USD', 'succeeded', payDate);
        }
      }
    }

    // Usage events — last 90 days, skip canceled users with low probability
    if (userStatus === 'active' || rand() < 0.3) {
      const daysOfActivity = randInt(5, 90);
      const usedDays = new Set<string>();
      for (let d = 0; d < daysOfActivity; d++) {
        const daysAgo = randInt(0, 89);
        const dateStr = addDays(NOW, -daysAgo).slice(0, 10);
        if (usedDays.has(userId + dateStr + 'api_call')) continue;
        usedDays.add(userId + dateStr + 'api_call');
        const feature = pick(FEATURES);
        const count = randInt(1, 150);
        const occurred = dateStr + ' ' + `${String(randInt(0, 23)).padStart(2, '0')}:00:00`;
        insertUsage.run(uid('evt'), userId, feature, count, occurred);
      }
    }
  }
});

console.log(`Seeding ${USER_COUNT} users...`);
seedAll();

const finalCount = (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c;
const subCount = (db.prepare('SELECT COUNT(*) as c FROM subscriptions').get() as { c: number }).c;
const payCount = (db.prepare('SELECT COUNT(*) as c FROM payments').get() as { c: number }).c;
const usageCount = (db.prepare('SELECT COUNT(*) as c FROM usage_events').get() as { c: number }).c;

console.log(`Seed complete:`);
console.log(`  users:          ${finalCount}`);
console.log(`  subscriptions:  ${subCount}`);
console.log(`  payments:       ${payCount}`);
console.log(`  usage_events:   ${usageCount}`);

db.close();
