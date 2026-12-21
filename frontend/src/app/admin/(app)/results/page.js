'use client';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import api from '@/lib/api';
import Link from 'next/link';

export default function ResultsPage() {
  const searchParams = useSearchParams();
  const initTestId = searchParams.get('testId') || '';

  const [tests, setTests] = useState([]);
  const [results, setResults] = useState([]);
  const [selectedTest, setSelectedTest] = useState(initTestId);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.get('/api/tests').then(({ data }) => setTests(data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedTest) { setResults([]); return; }
    setLoading(true);
    api.get(`/api/tests/${selectedTest}/results`)
      .then(({ data }) => setResults(data))
      .catch(() => setResults([]))
      .finally(() => setLoading(false));
  }, [selectedTest]);

  const deleteResult = async (resultId) => {
    if (!confirm('Bu natijani o\'chirishga ishonchingiz komilmi?')) return;
    try { await api.delete(`/api/tests/results/${resultId}`); setResults((prev) => prev.filter((r) => r.id !== resultId)); }
    catch (err) { alert(err.message); }
  };

  const filtered = results.filter((r) => {
    if (!search.trim()) return true;
    const s = search.toLowerCase();
    return (r.studentName || r.student?.fullName || '').toLowerCase().includes(s) ||
      (r.student?.username || '').toLowerCase().includes(s);
  });

  const avg = results.length ? Math.round(results.reduce((s, r) => s + (r.percentage || 0), 0) / results.length) : 0;

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-6">Natijalar</h1>

      {/* Test tanlash */}
      <div className="card p-5 mb-5">
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Test tanlang</label>
        <select className="input max-w-md" value={selectedTest} onChange={(e) => setSelectedTest(e.target.value)}>
          <option value="">— Test tanlang —</option>
          {tests.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
        </select>
      </div>

      {selectedTest && (
        <>
          {/* Stats */}
          {results.length > 0 && (
            <div className="grid grid-cols-3 gap-4 mb-5">
              <div className="card p-4 text-center">
                <div className="text-2xl font-bold text-slate-900 dark:text-white">{results.length}</div>
                <div className="text-sm text-slate-500">Jami natija</div>
              </div>
              <div className="card p-4 text-center">
                <div className="text-2xl font-bold text-indigo-600">{avg}%</div>
                <div className="text-sm text-slate-500">O'rtacha ball</div>
              </div>
              <div className="card p-4 text-center">
                <div className="text-2xl font-bold text-emerald-600">{results.filter((r) => (r.percentage || 0) >= 60).length}</div>
                <div className="text-sm text-slate-500">O'tganlar (≥60%)</div>
              </div>
            </div>
          )}

          {/* Search */}
          <div className="mb-4">
            <input className="input max-w-xs" placeholder="O'quvchi nomi bo'yicha qidirish..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>

          {loading ? (
            <div className="card p-12 text-center text-slate-400">Yuklanmoqda...</div>
          ) : filtered.length === 0 ? (
            <div className="card p-12 text-center">
              <div className="text-4xl mb-3">📊</div>
              <div className="text-slate-500">{search ? 'Topilmadi' : "Bu test uchun hali natija yo'q"}</div>
            </div>
          ) : (
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-800">
                    <tr>
                      <th className="text-left px-4 py-3 text-slate-500 font-medium">#</th>
                      <th className="text-left px-4 py-3 text-slate-500 font-medium">O'quvchi</th>
                      <th className="text-left px-4 py-3 text-slate-500 font-medium">Ball</th>
                      <th className="text-left px-4 py-3 text-slate-500 font-medium">Foiz</th>
                      <th className="text-left px-4 py-3 text-slate-500 font-medium">Vaqt</th>
                      <th className="text-left px-4 py-3 text-slate-500 font-medium">Sana</th>
                      <th className="px-4 py-3"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {filtered.map((r, i) => {
                      const name = r.studentName || r.student?.fullName || 'Noma\'lum';
                      const pct = r.percentage || 0;
                      return (
                        <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="px-4 py-3 text-slate-400">{i + 1}</td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-900 dark:text-white">{name}</div>
                            {r.student?.username && <div className="text-xs text-slate-400 font-mono">{r.student.username}</div>}
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{r.score || 0} / {r.maxScore || '—'}</td>
                          <td className="px-4 py-3">
                            <span className={`font-semibold ${pct >= 60 ? 'text-emerald-600' : pct >= 40 ? 'text-yellow-600' : 'text-red-600'}`}>{pct}%</span>
                          </td>
                          <td className="px-4 py-3 text-slate-500">{r.timeTaken ? `${Math.floor(r.timeTaken / 60)}:${String(r.timeTaken % 60).padStart(2, '0')}` : '—'}</td>
                          <td className="px-4 py-3 text-slate-500 text-xs">{r.createdAt ? new Date(r.createdAt).toLocaleString('uz-UZ') : '—'}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1">
                              <Link href={`/admin/results/${r.id}`} className="p-1.5 rounded text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20" title="Batafsil">
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                              </Link>
                              <button onClick={() => deleteResult(r.id)} className="p-1.5 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20" title="O'chirish">
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {!selectedTest && (
        <div className="card p-16 text-center">
          <div className="text-5xl mb-4">📈</div>
          <div className="text-slate-500">Natijalarni ko'rish uchun test tanlang</div>
        </div>
      )}
    </div>
  );
}
