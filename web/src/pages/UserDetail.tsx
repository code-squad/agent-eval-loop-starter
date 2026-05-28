import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api, UserDetailResponse } from '../lib/api.js';
import {
  formatKRW,
  formatDate,
  formatDateTime,
  PLAN_LABEL,
  STATUS_LABEL,
} from '../lib/utils.js';
import { SectionCard } from '../components/ui/Card.js';
import { Badge, statusVariant } from '../components/ui/Badge.js';

const FEATURE_LABEL: Record<string, string> = {
  api_call: 'API 호출',
  export: '내보내기',
  seat_invite: '시트 초대',
};

export function UserDetail() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<UserDetailResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    api
      .getUserDetail(id)
      .then(setData)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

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

  const { user, subscriptions, payments, recentUsage } = data;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Link to="/users" className="text-sm text-brand-600 hover:underline">
          사용자
        </Link>
        <span className="text-slate-400">/</span>
        <span className="text-sm text-slate-700">{user.name}</span>
      </div>

      {/* 기본 정보 */}
      <div className="bg-white rounded-card border border-slate-200 shadow-sm p-5">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">{user.name}</h1>
            <p className="text-sm text-slate-500 mt-0.5">{user.email}</p>
          </div>
          <Badge
            label={STATUS_LABEL[user.status] ?? user.status}
            variant={statusVariant(user.status)}
          />
        </div>
        <p className="text-xs text-slate-400 mt-3">
          가입일: {formatDateTime(user.created_at)}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 구독 이력 */}
        <SectionCard title="구독 이력">
          {subscriptions.length === 0 ? (
            <p className="text-sm text-slate-400">구독 이력이 없습니다.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {subscriptions.map((sub) => (
                <li key={sub.id} className="py-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-slate-800">
                      {PLAN_LABEL[sub.plan] ?? sub.plan} 플랜
                    </span>
                    <Badge
                      label={STATUS_LABEL[sub.status] ?? sub.status}
                      variant={statusVariant(sub.status)}
                    />
                  </div>
                  <div className="text-xs text-slate-400">
                    {formatDate(sub.started_at)}
                    {sub.canceled_at ? ` ~ ${formatDate(sub.canceled_at)}` : ' ~ 현재'}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        {/* 결제 이력 */}
        <SectionCard title="결제 이력">
          {payments.length === 0 ? (
            <p className="text-sm text-slate-400">결제 이력이 없습니다.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {payments.map((pay) => (
                <li key={pay.id} className="py-3 flex items-center justify-between">
                  <div>
                    <span className="text-sm font-medium text-slate-800">
                      {formatKRW(pay.amount_cents)}
                    </span>
                    <p className="text-xs text-slate-400">
                      {formatDateTime(pay.created_at)}
                    </p>
                  </div>
                  <Badge
                    label={STATUS_LABEL[pay.status] ?? pay.status}
                    variant={statusVariant(pay.status)}
                  />
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      {/* 사용량 (최근 90일) */}
      <SectionCard title="사용량 (최근 90일)">
        {recentUsage.length === 0 ? (
          <p className="text-sm text-slate-400">사용 기록이 없습니다.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {recentUsage.map((u) => (
              <div key={u.feature} className="bg-slate-50 rounded-lg p-4">
                <p className="text-xs text-slate-500 mb-1">
                  {FEATURE_LABEL[u.feature] ?? u.feature}
                </p>
                <p className="text-xl font-semibold text-slate-900">
                  {u.total.toLocaleString('ko-KR')}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  마지막: {formatDate(u.last_at)}
                </p>
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
