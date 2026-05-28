import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, User } from '../lib/api.js';
import { formatDateTime, STATUS_LABEL } from '../lib/utils.js';
import { Badge, statusVariant } from '../components/ui/Badge.js';

export function UserList() {
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getUsers()
      .then((res) => setUsers(res.users))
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

  if (error) {
    return (
      <div className="rounded-card bg-red-50 border border-red-200 p-4 text-red-700">
        데이터를 불러오지 못했습니다: {error}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-slate-900">사용자</h1>
        <span className="text-sm text-slate-500">{users.length.toLocaleString('ko-KR')}명</span>
      </div>

      <div className="bg-white rounded-card border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50">
              <th className="text-left px-4 py-3 font-medium text-slate-600">이름</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">이메일</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">상태</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">가입일</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-4 py-3">
                  <Link
                    to={`/users/${user.id}`}
                    className="font-medium text-brand-600 hover:underline"
                  >
                    {user.name}
                  </Link>
                </td>
                <td className="px-4 py-3 text-slate-600">{user.email}</td>
                <td className="px-4 py-3">
                  <Badge
                    label={STATUS_LABEL[user.status] ?? user.status}
                    variant={statusVariant(user.status)}
                  />
                </td>
                <td className="px-4 py-3 text-slate-500">
                  {formatDateTime(user.created_at)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {users.length === 0 && (
          <div className="px-4 py-8 text-center text-slate-400">사용자가 없습니다.</div>
        )}
      </div>
    </div>
  );
}
