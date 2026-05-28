import { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';

interface NavLinkProps {
  to: string;
  label: string;
  current: string;
}

function NavLink({ to, label, current }: NavLinkProps) {
  const active = current === to || (to !== '/' && current.startsWith(to));
  return (
    <Link
      to={to}
      className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
        active
          ? 'bg-brand-100 text-brand-700'
          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
      }`}
    >
      {label}
    </Link>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-surface-muted">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 flex items-center gap-6 h-14">
          <span className="font-semibold text-slate-900">SaaS Admin</span>
          <nav className="flex gap-1">
            <NavLink to="/" label="대시보드" current={location.pathname} />
            <NavLink to="/users" label="사용자" current={location.pathname} />
          </nav>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-6 py-8">{children}</main>
    </div>
  );
}
