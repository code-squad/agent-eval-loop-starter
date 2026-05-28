export function formatKRW(cents: number): string {
  const dollars = cents / 100;
  return new Intl.NumberFormat('ko-KR', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
  }).format(dollars);
}

export function formatDate(isoString: string): string {
  const d = new Date(isoString);
  return d.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

export function formatDateTime(isoString: string): string {
  const d = new Date(isoString);
  return d.toLocaleString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const PLAN_LABEL: Record<string, string> = {
  free: '무료',
  pro: 'Pro',
  enterprise: 'Enterprise',
};

export const STATUS_LABEL: Record<string, string> = {
  active: '활성',
  canceled: '해지',
  trialing: '체험판',
  succeeded: '성공',
  failed: '실패',
  refunded: '환불',
};
