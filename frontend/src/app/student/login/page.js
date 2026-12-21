'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { saveSession } from '@/lib/auth';
import Link from 'next/link';

export default function StudentLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const { data } = await api.post('/api/auth/student-login', { username, password });
      saveSession(data.token, 'student', { username: data.username, fullName: data.fullName, id: data.userId });
      router.push('/student/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Login yoki parol noto\'g\'ri');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <img src="/logo.svg" alt="SteamTest" className="h-12 mx-auto mb-3" />
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">O'quvchi kirishi</h1>
          <p className="text-slate-500 text-sm mt-1">Guruh o'quvchilari uchun</p>
        </div>

        <div className="card p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Login</label>
              <input
                className="input"
                placeholder="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Parol</label>
              <input
                className="input"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>

            {error && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 rounded-lg px-4 py-3 text-sm">
                {error}
              </div>
            )}

            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? 'Kirilmoqda...' : 'Kirish'}
            </button>
          </form>
        </div>

        <div className="text-center mt-5 space-y-2">
          <div>
            <Link href="/take-test" className="text-indigo-600 hover:text-indigo-700 text-sm font-medium">
              Umumiy test yechish →
            </Link>
          </div>
          <div>
            <Link href="/login" className="text-slate-400 hover:text-slate-600 text-sm">
              ← Orqaga
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
