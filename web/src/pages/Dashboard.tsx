import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, MetricsResponse } from '../lib/api.js';
import { formatKRW, formatDateTime, STATUS_LABEL } from '../lib/utils.js';
import { MetricCard, SectionCard } from '../components/ui/Card.js';
import { Badge, statusVariant } from '../components/ui/Badge.js';

export function Dashboard() {
  const [data, setData] = useState<MetricsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getMetrics()
      .then(setData)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48 text-slate-400">
        불러오는 중...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-card bg-red-50 border border-red-200 p-4 text-red-700">
        데이터를 불러오지 못했습니다: {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-slate-900">대시보드</h1>

      {/* 지표 카드 4개 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard title="전체 가입자" value={data.totalUsers.toLocaleString('ko-KR') + '명'} />
        <MetricCard
          title="현재 MRR"
          value={formatKRW(data.mrrCents)}
          sub="활성 구독 기준"
        />
        <MetricCard
          title="결제 성공률 (30일)"
          value={data.paymentSuccessRate.toFixed(1) + '%'}
        />
        <MetricCard
          title="활성 사용자 (7일)"
          value={data.activeUsers7d.toLocaleString('ko-KR') + '명'}
        />
      </div>

      {/* 최근 목록 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 최근 가입 */}
        <SectionCard title="최근 가입">
          <ul className="divide-y divide-slate-100">
            {data.recentSignups.map((u) => (
              <li key={u.id} className="py-3 flex justify-between items-center">
                <div>
                  <Link
                    to={`/users/${u.id}`}
                    className="text-sm font-medium text-brand-600 hover:underline"
                  >
                    {u.name}
                  </Link>
                  <p className="text-xs text-slate-400">{u.email}</p>
                </div>
                <span className="text-xs text-slate-400">
                  {formatDateTime(u.created_at)}
                </span>
              </li>
            ))}
          </ul>
        </SectionCard>

        {/* 최근 결제 */}
        <SectionCard title="최근 결제">
          <ul className="divide-y divide-slate-100">
            {data.recentPayments.map((p) => (
              <li key={p.id} className="py-3 flex justify-between items-center">
                <div>
                  <p className="text-sm font-medium text-slate-800">{p.user_name}</p>
                  <p className="text-xs text-slate-400">{formatDateTime(p.created_at)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{formatKRW(p.amount_cents)}</span>
                  <Badge
                    label={STATUS_LABEL[p.status] ?? p.status}
                    variant={statusVariant(p.status)}
                  />
                </div>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>
    </div>
  );
}
