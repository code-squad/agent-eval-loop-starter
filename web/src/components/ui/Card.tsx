import { ReactNode } from 'react';

interface CardProps {
  title: string;
  value: string | number;
  sub?: string;
  className?: string;
}

export function MetricCard({ title, value, sub, className = '' }: CardProps) {
  return (
    <div
      className={`bg-white rounded-card border border-slate-200 p-5 shadow-sm ${className}`}
    >
      <p className="text-sm text-slate-500 mb-1">{title}</p>
      <p className="text-2xl font-semibold text-slate-900">{value}</p>
      {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
    </div>
  );
}

interface SectionCardProps {
  title?: string;
  children: ReactNode;
  className?: string;
}

export function SectionCard({ title, children, className = '' }: SectionCardProps) {
  return (
    <div className={`bg-white rounded-card border border-slate-200 shadow-sm ${className}`}>
      {title && (
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-800">{title}</h2>
        </div>
      )}
      <div className="p-5">{children}</div>
    </div>
  );
}
