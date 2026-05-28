import { Router } from 'express';
import { getDb } from '../db.js';

const router = Router();

router.get('/', (_req, res) => {
  const db = getDb();

  // 가입자 합계
  const totalUsers = (
    db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number }
  ).count;

  // 현재 시점 MRR (active 구독 기준, 월 환산)
  const PLAN_MONTHLY: Record<string, number> = {
    free: 0,
    pro: 4900,
    enterprise: 19900,
  };
  const activeSubscriptions = db
    .prepare(
      `SELECT plan FROM subscriptions
       WHERE status = 'active' AND (canceled_at IS NULL OR canceled_at > datetime('now'))`
    )
    .all() as { plan: string }[];
  const mrrCents = activeSubscriptions.reduce((sum, sub) => {
    return sum + (PLAN_MONTHLY[sub.plan] ?? 0);
  }, 0);

  // 결제 성공률 (최근 30일)
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const paymentStats = db
    .prepare(
      `SELECT
         COUNT(*) as total,
         SUM(CASE WHEN status = 'succeeded' THEN 1 ELSE 0 END) as succeeded
       FROM payments
       WHERE created_at >= ?`
    )
    .get(thirtyDaysAgo) as { total: number; succeeded: number };
  const paymentSuccessRate =
    paymentStats.total > 0
      ? Math.round((paymentStats.succeeded / paymentStats.total) * 1000) / 10
      : 0;

  // 활성 사용자 (최근 7일 — usage_events 기준)
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const activeUsers7d = (
    db
      .prepare(
        `SELECT COUNT(DISTINCT user_id) as count FROM usage_events WHERE occurred_at >= ?`
      )
      .get(sevenDaysAgo) as { count: number }
  ).count;

  // 최근 가입 5명
  const recentSignups = db
    .prepare(
      `SELECT id, name, email, created_at FROM users ORDER BY created_at DESC LIMIT 5`
    )
    .all();

  // 최근 결제 5건
  const recentPayments = db
    .prepare(
      `SELECT p.id, p.amount_cents, p.currency, p.status, p.created_at, u.name as user_name
       FROM payments p
       JOIN users u ON u.id = p.user_id
       ORDER BY p.created_at DESC LIMIT 5`
    )
    .all();

  res.json({
    totalUsers,
    mrrCents,
    paymentSuccessRate,
    activeUsers7d,
    recentSignups,
    recentPayments,
  });
});

export default router;
