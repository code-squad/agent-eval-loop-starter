interface BadgeProps {
  label: string;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'muted';
}

const VARIANTS: Record<string, string> = {
  default: 'bg-slate-100 text-slate-700',
  success: 'bg-green-50 text-green-700',
  warning: 'bg-amber-50 text-amber-700',
  danger: 'bg-red-50 text-red-700',
  muted: 'bg-slate-50 text-slate-500',
};

export function Badge({ label, variant = 'default' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${VARIANTS[variant]}`}
    >
      {label}
    </span>
  );
}

export function statusVariant(
  status: string
): 'success' | 'warning' | 'danger' | 'muted' | 'default' {
  const map: Record<string, 'success' | 'warning' | 'danger' | 'muted' | 'default'> = {
    active: 'success',
    succeeded: 'success',
    trialing: 'warning',
    canceled: 'muted',
    failed: 'danger',
    refunded: 'muted',
  };
  return map[status] ?? 'default';
}
