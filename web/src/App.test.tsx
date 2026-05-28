import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Dashboard } from './pages/Dashboard.js';
import { UserList } from './pages/UserList.js';

vi.mock('./lib/api.js', () => ({
  api: {
    getMetrics: vi.fn().mockResolvedValue({
      totalUsers: 1234,
      mrrCents: 490000,
      paymentSuccessRate: 96.5,
      activeUsers7d: 320,
      recentSignups: [
        { id: 'u1', name: '김지민', email: 'jimin@test.com', created_at: '2026-05-20 10:00:00' },
      ],
      recentPayments: [
        {
          id: 'p1',
          amount_cents: 4900,
          currency: 'USD',
          status: 'succeeded',
          created_at: '2026-05-21 12:00:00',
          user_name: '김지민',
        },
      ],
    }),
    getUsers: vi.fn().mockResolvedValue({
      users: [
        { id: 'u1', name: '김지민', email: 'jimin@test.com', status: 'active', created_at: '2026-05-01 00:00:00' },
        { id: 'u2', name: '이준혁', email: 'junhyuk@test.com', status: 'canceled', created_at: '2026-04-15 00:00:00' },
      ],
    }),
    getUserDetail: vi.fn(),
  },
}));

function renderWithRouter(ui: React.ReactElement) {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

describe('대시보드 페이지', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('지표 카드 4개가 렌더링된다', async () => {
    renderWithRouter(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByText('전체 가입자')).toBeInTheDocument();
      expect(screen.getByText('현재 MRR')).toBeInTheDocument();
      expect(screen.getByText('결제 성공률 (30일)')).toBeInTheDocument();
      expect(screen.getByText('활성 사용자 (7일)')).toBeInTheDocument();
    });
  });

  it('최근 가입 목록이 렌더링된다', async () => {
    renderWithRouter(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByText('최근 가입')).toBeInTheDocument();
      expect(screen.getAllByText('김지민').length).toBeGreaterThan(0);
    });
  });
});

describe('사용자 리스트 페이지', () => {
  it('사용자 목록 테이블이 렌더링된다', async () => {
    renderWithRouter(<UserList />);
    await waitFor(() => {
      expect(screen.getByText('사용자')).toBeInTheDocument();
      expect(screen.getByText('김지민')).toBeInTheDocument();
      expect(screen.getByText('이준혁')).toBeInTheDocument();
    });
  });
});
