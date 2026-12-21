'use client';
import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import Link from 'next/link';
import { getSocket } from '@/lib/socket';

export default function TestsPage() {
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionIds, setActionIds] = useState(new Set());
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    try { const { data } = await api.get('/api/tests'); setTests(data); } catch {}
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  // Real-time sync via WebSocket
  useEffect(() => {
    const socket = getSocket();
    const handler = () => load();
    socket.on('testStarted', handler);
    socket.on('testStopped', handler);
    return () => { socket.off('testStarted', handler); socket.off('testStopped', handler); };
  }, [load]);

  const withAction = async (id, fn) => {
    setActionIds((s) => new Set(s).add(id));
    try { await fn(); await load(); } catch (err) { alert(err.message); }
    setActionIds((s) => { const n = new Set(s); n.delete(id); return n; });
  };

  const toggleTest = (test) =>
    withAction(test.id, () =>
      test.isStarted ? api.post(`/api/tests/${test.id}/stop`) : api.post(`/api/tests/${test.id}/start`)
    );

  const duplicateTest = (id) => withAction(id, () => api.post(`/api/tests/${id}/duplicate`));

  const deleteTest = async (id, title) => {
    if (!confirm(`"${title}" testini o'chirishga ishonchingiz komilmi?`)) return;
    withAction(id, () => api.delete(`/api/tests/${id}`));
  };

  const filtered = tests.filter((t) =>
    !search.trim() || t.title.toLowerCase().includes(search.toLowerCase()) || t.testLogin?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Testlar</h1>
        <Link href="/admin/tests/create" className="btn-primary text-sm flex items-center gap-2">
          <span>+</span> Yangi test
        </Link>
      </div>

      {/* Search */}
      <div className="mb-5">
        <input
          className="input max-w-sm"
          placeholder="Qidirish (sarlavha, login)..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => <div key={i} className="card p-5 h-20 animate-pulse bg-slate-100 dark:bg-slate-800" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-12 text-center">
          <div className="text-5xl mb-4">📝</div>
          <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300 mb-2">
            {search ? 'Topilmadi' : 'Hali test yo\'q'}
          </h3>
          {!search && <Link href="/admin/tests/create" className="btn-primary text-sm inline-flex">+ Yangi test yaratish</Link>}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((test) => {
            const busy = actionIds.has(test.id);
            return (
              <div key={test.id} className={`card p-4 flex items-center gap-4 transition-opacity ${busy ? 'opacity-60' : ''}`}>
                {/* Status dot */}
                <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${test.isStarted ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`} />

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-slate-900 dark:text-white truncate">{test.title}</span>
                    {test.isStarted && <span className="badge bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 text-xs">Faol</span>}
                    {test.isPublic && <span className="badge bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 text-xs">Umumiy</span>}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-3">
                    <span className="font-mono">login: {test.testLogin}</span>
                    <span>⏱ {test.duration} daqiqa</span>
                    <span>❓ {test.questionCount || '—'} savol</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0">
                  {/* Start / Stop */}
                  <button
                    onClick={() => toggleTest(test)}
                    disabled={busy}
                    title={test.isStarted ? 'To\'xtatish' : 'Boshlash'}
                    className={`p-2 rounded-lg text-sm font-medium transition-colors ${test.isStarted ? 'bg-red-100 text-red-600 hover:bg-red-200 dark:bg-red-900/20 dark:text-red-400' : 'bg-emerald-100 text-emerald-600 hover:bg-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400'}`}
                  >
                    {test.isStarted ? (
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2" /></svg>
                    ) : (
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7L8 5z" /></svg>
                    )}
                  </button>

                  {/* Results */}
                  <Link href={`/admin/results?testId=${test.id}`} className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-colors" title="Natijalar">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                  </Link>

                  {/* Edit */}
                  <Link href={`/admin/tests/${test.id}`} className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-colors" title="Tahrirlash">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                  </Link>

                  {/* Duplicate */}
                  <button onClick={() => duplicateTest(test.id)} disabled={busy} className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors" title="Nusxa olish">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                  </button>

                  {/* Delete */}
                  <button onClick={() => deleteTest(test.id, test.title)} disabled={busy} className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors" title="O'chirish">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
