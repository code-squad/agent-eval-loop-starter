import { Router } from 'express';
import { getDb } from '../db.js';

const router = Router();

// 사용자 리스트 (기본 정렬 — 가입일 내림차순)
router.get('/', (_req, res) => {
  const db = getDb();
  const users = db
    .prepare(
      `SELECT id, name, email, status, created_at FROM users ORDER BY created_at DESC`
    )
    .all();
  res.json({ users });
});

// 사용자 상세
router.get('/:id', (req, res) => {
  const db = getDb();
  const user = db
    .prepare(`SELECT id, name, email, status, created_at FROM users WHERE id = ?`)
    .get(req.params.id);

  if (!user) {
    res.status(404).json({ error: '사용자를 찾을 수 없습니다.' });
    return;
  }

  const subscriptions = db
    .prepare(
      `SELECT id, plan, status, started_at, canceled_at
       FROM subscriptions WHERE user_id = ? ORDER BY started_at DESC`
    )
    .all(req.params.id);

  const payments = db
    .prepare(
      `SELECT id, amount_cents, currency, status, created_at
       FROM payments WHERE user_id = ? ORDER BY created_at DESC`
    )
    .all(req.params.id);

  const recentUsage = db
    .prepare(
      `SELECT feature, SUM(count) as total, MAX(occurred_at) as last_at
       FROM usage_events
       WHERE user_id = ? AND occurred_at >= date('now', '-90 days')
       GROUP BY feature`
    )
    .all(req.params.id);

  res.json({ user, subscriptions, payments, recentUsage });
});

export default router;
