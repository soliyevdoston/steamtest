'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import Link from 'next/link';

export default function StudentResultsPage() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/student/results').then(({ data }) => setResults(data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const requestRetake = async (resultId, testId) => {
    const message = prompt("Qayta yechish sababini kiriting (ixtiyoriy):");
    if (message === null) return;
    try {
      await api.post('/api/student/retake', { testId, message: message || '' });
      alert("So'rovingiz adminga yuborildi!");
    } catch (err) { alert(err.response?.data?.message || err.message); }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-6">Mening natijalarim</h1>

      {loading ? (
        <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="card p-5 h-20 animate-pulse bg-slate-100 dark:bg-slate-800" />)}</div>
      ) : results.length === 0 ? (
        <div className="card p-16 text-center">
          <div className="text-5xl mb-4">📊</div>
          <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300">Hali test yechilmagan</h3>
        </div>
      ) : (
        <div className="space-y-3">
          {results.map((r) => {
            const pct = r.percentage || 0;
            return (
              <div key={r.id} className="card p-4 flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${pct >= 60 ? 'bg-emerald-100 text-emerald-700' : pct >= 40 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>
                  {pct}%
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-slate-900 dark:text-white truncate">{r.test?.title || '—'}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {r.score} / {r.maxScore} ball
                    {r.timeTaken && <span className="ml-2">⏱ {Math.floor(r.timeTaken / 60)}:{String(r.timeTaken % 60).padStart(2, '0')}</span>}
                    <span className="ml-2">{r.createdAt ? new Date(r.createdAt).toLocaleDateString('uz-UZ') : ''}</span>
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Link href={`/student/results/${r.id}`} className="btn-secondary text-xs py-1.5 px-3">Ko'rish</Link>
                  <button onClick={() => requestRetake(r.id, r.testId)} className="text-xs text-indigo-600 hover:text-indigo-700 font-medium px-2 py-1.5 rounded hover:bg-indigo-50 transition-colors">🔄 Qayta</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
